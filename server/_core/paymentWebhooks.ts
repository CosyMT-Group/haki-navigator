/**
 * Real payment webhook endpoints -- plain Express routes, not tRPC, because
 * both Safaricom's and Stripe's servers POST here directly. Must be
 * registered BEFORE the app-wide express.json() middleware in index.ts:
 * Stripe's signature verification needs the raw, unparsed request body, and
 * once a body-parser has consumed the stream there's no getting it back.
 */
import type { Express } from "express";
import express from "express";
import { parseMpesaCallback, type MpesaCallbackBody } from "../payments/mpesa";
import { constructWebhookEvent } from "../payments/stripe";
import { completePayment, failPayment, findPaymentByProviderReference } from "../payments/completePayment";

export function registerPaymentWebhooks(app: Express) {
  // M-Pesa doesn't sign its callbacks the way Stripe does -- Daraja's own
  // security model is the CallBackURL itself being unguessable-ish plus the
  // CheckoutRequestID round-trip; normal JSON body parsing is fine here.
  app.post("/api/webhooks/mpesa", express.json(), async (req, res) => {
    try {
      const result = parseMpesaCallback(req.body as MpesaCallbackBody);
      const payment = await findPaymentByProviderReference(result.checkoutRequestId);
      if (!payment) {
        console.warn("[mpesa webhook] No payment found for CheckoutRequestID", result.checkoutRequestId);
        // Still 200 -- Safaricom retries on non-2xx, and there's nothing
        // more we can do for an unrecognized reference.
        return res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
      }
      if (result.success) {
        await completePayment(payment.id, result.mpesaReceiptNumber);
      } else {
        await failPayment(payment.id, result.resultDesc);
      }
      res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
    } catch (err) {
      console.error("[mpesa webhook] Error processing callback:", (err as Error).message);
      // Still 200 -- a malformed callback isn't something a Safaricom retry will fix.
      res.status(200).json({ ResultCode: 0, ResultDesc: "Accepted" });
    }
  });

  app.post("/api/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res) => {
    const signature = req.headers["stripe-signature"];
    if (!signature || typeof signature !== "string") {
      return res.status(400).send("Missing Stripe-Signature header.");
    }
    let event;
    try {
      event = constructWebhookEvent(req.body as Buffer, signature);
    } catch (err) {
      console.error("[stripe webhook] Signature verification failed:", (err as Error).message);
      return res.status(400).send(`Webhook signature verification failed.`);
    }

    try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as { id: string; metadata?: Record<string, string> };
        const paymentId = session.metadata?.paymentId ? Number(session.metadata.paymentId) : undefined;
        if (paymentId) {
          await completePayment(paymentId, session.id);
        } else {
          console.warn("[stripe webhook] checkout.session.completed with no paymentId in metadata", session.id);
        }
      }
      res.json({ received: true });
    } catch (err) {
      console.error("[stripe webhook] Error processing event:", (err as Error).message);
      res.status(500).json({ error: "Internal error processing webhook." });
    }
  });
}
