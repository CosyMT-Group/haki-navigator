/**
 * Stripe integration — Checkout Session for card payments.
 *
 * Requires STRIPE_SECRET_KEY (test mode: sk_test_...) via env var, created
 * by whoever owns this deployment at https://dashboard.stripe.com/apikeys
 * (account creation isn't something this code can do on its own). Until
 * it's set, createCheckoutSession throws a clear, honest configuration
 * error rather than pretending to succeed.
 *
 * STRIPE_WEBHOOK_SECRET (whsec_...) is required separately to verify
 * webhook signatures -- get it from the Stripe CLI (`stripe listen`) for
 * local testing, or the Dashboard's webhook endpoint config for production.
 */
import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe is not configured — set STRIPE_SECRET_KEY (from dashboard.stripe.com/apikeys) to enable real card payments.");
  }
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
}

export async function createCheckoutSession(params: {
  amountKes: number;
  productName: string;
  advertisementId: number;
  paymentId: number;
}): Promise<{ sessionId: string; url: string }> {
  const stripe = getStripe();
  const publicUrl = process.env.PUBLIC_APP_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          // Stripe's smallest supported zero-decimal currency for KES;
          // amount is passed as the whole-unit integer per Stripe's own
          // zero-decimal-currency convention (no *100 cents conversion).
          currency: "kes",
          product_data: { name: params.productName },
          unit_amount: Math.max(100, Math.round(params.amountKes)),
        },
        quantity: 1,
      },
    ],
    success_url: `${publicUrl}/watch/haki-preview?payment=success`,
    cancel_url: `${publicUrl}/watch/haki-preview?payment=cancelled`,
    metadata: {
      advertisementId: String(params.advertisementId),
      paymentId: String(params.paymentId),
    },
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return { sessionId: session.id, url: session.url };
}

export function constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured — webhook signature cannot be verified.");
  }
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
}
