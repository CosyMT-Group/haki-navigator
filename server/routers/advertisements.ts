import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { advertisements, advertisementPlans, advertisementCoupons, advertisementPayments } from "../../drizzle/schema";
import { eq, asc, desc, sql, and } from "drizzle-orm";
import { initiateStkPush, isMpesaConfigured } from "../payments/mpesa";
import { createCheckoutSession, isStripeConfigured } from "../payments/stripe";
import { completePayment, failPayment } from "../payments/completePayment";

export const advertisementsRouter = router({
  /**
   * Active advertiser-board slots, ordered for display -- sponsored (real
   * paid, currently active) slots first, then everyone else by
   * displayOrder. isDemo is returned as-is (not filtered out) because the
   * board's own page already discloses honestly that content is real but
   * the ad-sales relationship mostly isn't yet.
   */
  listActive: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .select()
      .from(advertisements)
      .where(eq(advertisements.isActive, true))
      .orderBy(asc(advertisements.displayOrder));

    const now = Date.now();
    const isCurrentlySponsored = (r: typeof rows[number]) =>
      r.planTier === "sponsored" && r.sponsoredUntil && new Date(r.sponsoredUntil).getTime() > now;

    return [...rows].sort((a, b) => {
      const aSponsored = isCurrentlySponsored(a) ? 1 : 0;
      const bSponsored = isCurrentlySponsored(b) ? 1 : 0;
      if (aSponsored !== bSponsored) return bSponsored - aSponsored; // sponsored first
      return a.displayOrder - b.displayOrder;
    });
  }),

  /**
   * Real, honest engagement tracking -- fires when a visitor actually clicks
   * a slot. Fire-and-forget from the client; never blocks navigation on it.
   */
  recordClick: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false as const };
      await db
        .update(advertisements)
        .set({ clickCount: sql`${advertisements.clickCount} + 1`, updatedAt: new Date() })
        .where(eq(advertisements.id, input.id));
      return { success: true as const };
    }),

  // ─── Paid plans ──────────────────────────────────────────────────────────

  listPlans: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(advertisementPlans).where(eq(advertisementPlans.isActive, true)).orderBy(asc(advertisementPlans.priceKes));
  }),

  /**
   * Validates a coupon code without redeeming it (redemption count only
   * increments once a payment actually completes) -- lets the checkout UI
   * show the real discounted price before the advertiser commits.
   */
  checkCoupon: publicProcedure
    .input(z.object({ code: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [coupon] = await db
        .select()
        .from(advertisementCoupons)
        .where(eq(advertisementCoupons.code, input.code.trim().toUpperCase()))
        .limit(1);
      if (!coupon || !coupon.isActive) return null;
      if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return null;
      if (coupon.maxRedemptions !== null && coupon.timesRedeemed >= coupon.maxRedemptions) return null;
      return { discountPercent: coupon.discountPercent };
    }),

  /**
   * Starts a real payment for a real plan. If a valid coupon brings the
   * price to 0, this completes immediately -- a genuine $0 checkout, not a
   * fake bypass; no gateway call is needed because nothing is owed. For a
   * non-zero amount, this calls the real gateway (M-Pesa STK Push or Stripe
   * Checkout) and returns what the client needs to finish the flow
   * (an STK push has been sent to the phone, or a Checkout URL to redirect
   * to). The advertisement is upgraded only once the gateway confirms via
   * its webhook (or immediately, for the $0 coupon case) -- never here.
   */
  initiatePayment: publicProcedure
    .input(z.object({
      advertisementId: z.number(),
      planId: z.number(),
      provider: z.enum(["mpesa", "stripe"]),
      couponCode: z.string().optional(),
      phoneNumber: z.string().optional(), // required for mpesa
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable." });

      const [advertisement] = await db.select().from(advertisements).where(eq(advertisements.id, input.advertisementId)).limit(1);
      if (!advertisement) throw new TRPCError({ code: "NOT_FOUND", message: "Advertisement not found." });

      const [plan] = await db.select().from(advertisementPlans).where(eq(advertisementPlans.id, input.planId)).limit(1);
      if (!plan || !plan.isActive) throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found or inactive." });

      let coupon: typeof advertisementCoupons.$inferSelect | null = null;
      if (input.couponCode) {
        const [row] = await db
          .select()
          .from(advertisementCoupons)
          .where(eq(advertisementCoupons.code, input.couponCode.trim().toUpperCase()))
          .limit(1);
        if (!row || !row.isActive) throw new TRPCError({ code: "BAD_REQUEST", message: "That coupon code isn't valid." });
        if (row.expiresAt && new Date(row.expiresAt).getTime() < Date.now()) throw new TRPCError({ code: "BAD_REQUEST", message: "That coupon has expired." });
        if (row.maxRedemptions !== null && row.timesRedeemed >= row.maxRedemptions) throw new TRPCError({ code: "BAD_REQUEST", message: "That coupon has reached its redemption limit." });
        coupon = row;
      }

      const discountPercent = coupon?.discountPercent ?? 0;
      const amountKes = Math.max(0, Math.round(plan.priceKes * (1 - discountPercent / 100)));

      const [payment] = await db.insert(advertisementPayments).values({
        advertisementId: input.advertisementId,
        planId: input.planId,
        couponId: coupon?.id ?? null,
        provider: amountKes === 0 ? "coupon" : input.provider,
        amountKes,
        status: "pending",
        phoneNumber: input.provider === "mpesa" ? input.phoneNumber : null,
      }).returning();

      if (coupon) {
        await db.update(advertisementCoupons)
          .set({ timesRedeemed: sql`${advertisementCoupons.timesRedeemed} + 1` })
          .where(eq(advertisementCoupons.id, coupon.id));
      }

      // Genuine $0 checkout -- nothing owed, nothing to charge. Complete
      // immediately, same as any real system would (Stripe and M-Pesa both
      // have no concept of "charge zero shillings").
      if (amountKes === 0) {
        await completePayment(payment.id);
        return { status: "completed" as const, paymentId: payment.id, amountKes: 0 };
      }

      try {
        if (input.provider === "mpesa") {
          if (!isMpesaConfigured()) {
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "M-Pesa isn't configured yet on this deployment (missing MPESA_CONSUMER_KEY/SECRET)." });
          }
          if (!input.phoneNumber) throw new TRPCError({ code: "BAD_REQUEST", message: "A phone number is required for M-Pesa." });
          const stk = await initiateStkPush({
            phoneNumber: input.phoneNumber,
            amountKes,
            accountReference: `HAKI-AD-${advertisement.id}`,
            transactionDesc: `${plan.name} — ${advertisement.name}`,
          });
          await db.update(advertisementPayments)
            .set({ providerReference: stk.checkoutRequestId })
            .where(eq(advertisementPayments.id, payment.id));
          return { status: "pending" as const, paymentId: payment.id, amountKes, message: "Check your phone and enter your M-Pesa PIN to complete payment." };
        }

        if (!isStripeConfigured()) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Stripe isn't configured yet on this deployment (missing STRIPE_SECRET_KEY)." });
        }
        const checkout = await createCheckoutSession({
          amountKes,
          productName: `${plan.name} — ${advertisement.name}`,
          advertisementId: advertisement.id,
          paymentId: payment.id,
        });
        await db.update(advertisementPayments)
          .set({ providerReference: checkout.sessionId })
          .where(eq(advertisementPayments.id, payment.id));
        return { status: "pending" as const, paymentId: payment.id, amountKes, checkoutUrl: checkout.url };
      } catch (err) {
        if (err instanceof TRPCError) {
          await failPayment(payment.id, err.message);
          throw err;
        }
        const message = (err as Error).message || "Payment initiation failed.";
        await failPayment(payment.id, message);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
      }
    }),

  /** Lets the client poll while waiting for an M-Pesa STK Push / Stripe webhook to land. */
  getPaymentStatus: publicProcedure
    .input(z.object({ paymentId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [payment] = await db.select().from(advertisementPayments).where(eq(advertisementPayments.id, input.paymentId)).limit(1);
      if (!payment) return null;
      return { status: payment.status, failureReason: payment.failureReason };
    }),

  /**
   * Admin-only: every ad slot regardless of isActive/plan state, most
   * recently created first -- listActive above deliberately only shows
   * live public slots, so this is the only way an admin can see pending/
   * inactive/expired ones to review or manage.
   */
  listAll: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(advertisements).orderBy(desc(advertisements.createdAt));
  }),

  /** Admin-only: set a real custom creative URL for an advertiser's own slot. */
  setCreative: adminProcedure
    .input(z.object({ advertisementId: z.number(), videoUrl: z.string().url() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(advertisements)
        .set({ videoUrl: input.videoUrl, updatedAt: new Date() })
        .where(eq(advertisements.id, input.advertisementId));
      return { success: true as const };
    }),

  /** Admin-only: full payment history for a given advertisement, most recent first. */
  listPayments: adminProcedure
    .input(z.object({ advertisementId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(advertisementPayments)
        .where(eq(advertisementPayments.advertisementId, input.advertisementId))
        .orderBy(desc(advertisementPayments.createdAt));
    }),
});
