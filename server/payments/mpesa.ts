/**
 * M-Pesa Daraja API integration — Lipa Na M-Pesa Online (STK Push).
 *
 * Real integration against Safaricom's actual Daraja API contract (sandbox
 * by default: https://sandbox.safaricom.co.ke). Requires real credentials
 * via env vars to actually call the API -- MPESA_CONSUMER_KEY and
 * MPESA_CONSUMER_SECRET come from a free Safaricom Developer account
 * (https://developer.safaricom.co.ke), created and provided by whoever owns
 * this deployment (not something this code can generate itself). Until
 * those are set, initiateStkPush throws a clear, honest configuration
 * error rather than silently pretending to succeed.
 *
 * MPESA_SHORTCODE and MPESA_PASSKEY default to Safaricom's own published
 * sandbox test values (174379 / the well-known public sandbox passkey from
 * Daraja's official getting-started docs) -- these are not secrets, every
 * developer testing against the sandbox uses the same two values. Override
 * both when moving to production with a real paybill/till shortcode.
 */
import axios from "axios";

const MPESA_ENV = process.env.MPESA_ENV === "production" ? "production" : "sandbox";
const BASE_URL = MPESA_ENV === "production"
  ? "https://api.safaricom.co.ke"
  : "https://sandbox.safaricom.co.ke";

const SHORTCODE = process.env.MPESA_SHORTCODE || "174379";
const PASSKEY = process.env.MPESA_PASSKEY || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919";

export function isMpesaConfigured(): boolean {
  return !!(process.env.MPESA_CONSUMER_KEY && process.env.MPESA_CONSUMER_SECRET);
}

async function getAccessToken(): Promise<string> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  if (!consumerKey || !consumerSecret) {
    throw new Error("M-Pesa is not configured — set MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET (from developer.safaricom.co.ke) to enable real payments.");
  }
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const { data } = await axios.get(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  return data.access_token as string;
}

function timestampNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** Normalizes a Kenyan phone number to Daraja's required 2547XXXXXXXX / 2541XXXXXXXX format. */
export function normalizeKenyanPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) {
    if (digits.length === 9) return `254${digits}`;
  }
  throw new Error(`"${input}" doesn't look like a valid Kenyan phone number.`);
}

export interface StkPushResult {
  checkoutRequestId: string;
  merchantRequestId: string;
  responseDescription: string;
}

/**
 * Initiates a real STK Push (the customer gets a real PIN prompt on their
 * phone). CallBackURL must be a publicly reachable HTTPS URL Safaricom's
 * servers can POST the result to -- set PUBLIC_APP_URL for this to resolve
 * correctly outside local development.
 */
export async function initiateStkPush(params: {
  phoneNumber: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}): Promise<StkPushResult> {
  const token = await getAccessToken();
  const phone = normalizeKenyanPhone(params.phoneNumber);
  const timestamp = timestampNow();
  const password = Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString("base64");
  const publicUrl = process.env.PUBLIC_APP_URL || "http://localhost:3000";

  const { data } = await axios.post(
    `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
    {
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.max(1, Math.round(params.amountKes)),
      PartyA: phone,
      PartyB: SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: `${publicUrl}/api/webhooks/mpesa`,
      AccountReference: params.accountReference,
      TransactionDesc: params.transactionDesc,
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (data.ResponseCode !== "0") {
    throw new Error(data.ResponseDescription || "M-Pesa declined the STK Push request.");
  }

  return {
    checkoutRequestId: data.CheckoutRequestID,
    merchantRequestId: data.MerchantRequestID,
    responseDescription: data.ResponseDescription,
  };
}

/** Shape of the callback Safaricom's servers POST to CallBackURL. */
export interface MpesaCallbackBody {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: {
        Item: Array<{ Name: string; Value?: string | number }>;
      };
    };
  };
}

export function parseMpesaCallback(body: MpesaCallbackBody) {
  const cb = body.Body.stkCallback;
  const success = cb.ResultCode === 0;
  const items = cb.CallbackMetadata?.Item ?? [];
  const get = (name: string) => items.find((i) => i.Name === name)?.Value;
  return {
    checkoutRequestId: cb.CheckoutRequestID,
    success,
    resultDesc: cb.ResultDesc,
    mpesaReceiptNumber: success ? String(get("MpesaReceiptNumber") ?? "") : undefined,
    amount: success ? Number(get("Amount") ?? 0) : undefined,
  };
}
