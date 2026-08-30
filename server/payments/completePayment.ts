/**
 * Shared "mark a payment completed and upgrade the advertisement" logic --
 * used by the coupon ($0) path, the M-Pesa callback, and the Stripe webhook,
 * so all three paths apply the exact same real upgrade, not three
 * slightly-different copies of it.
 */
import { getDb } from "../db";
import { advertisementPayments, advertisements, advertisementPlans } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function completePayment(paymentId: number, providerReference?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable.");

  const [payment] = await db.select().from(advertisementPayments).where(eq(advertisementPayments.id, paymentId)).limit(1);
  if (!payment) throw new Error(`Payment ${paymentId} not found.`);
  if (payment.status === "completed") return; // idempotent -- a retried webhook must not double-apply

  const [plan] = await db.select().from(advertisementPlans).where(eq(advertisementPlans.id, payment.planId)).limit(1);
  if (!plan) throw new Error(`Plan ${payment.planId} not found.`);

  const sponsoredUntil = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);

  await db.update(advertisementPayments)
    .set({ status: "completed", completedAt: new Date(), providerReference: providerReference ?? payment.providerReference })
    .where(eq(advertisementPayments.id, paymentId));

  await db.update(advertisements)
    .set({ planTier: "sponsored", sponsoredUntil, updatedAt: new Date() })
    .where(eq(advertisements.id, payment.advertisementId));
}

export async function failPayment(paymentId: number, reason: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(advertisementPayments)
    .set({ status: "failed", failureReason: reason })
    .where(eq(advertisementPayments.id, paymentId));
}

export async function findPaymentByProviderReference(providerReference: string) {
  const db = await getDb();
  if (!db) return null;
  const [payment] = await db.select().from(advertisementPayments).where(eq(advertisementPayments.providerReference, providerReference)).limit(1);
  return payment ?? null;
}
