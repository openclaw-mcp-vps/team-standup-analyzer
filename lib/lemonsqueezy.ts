import { createHmac, timingSafeEqual } from "node:crypto";

export type StripeWebhookEvent = {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      customer_email?: string | null;
      customer_details?: {
        email?: string | null;
      };
    };
  };
};

export function getStripePaymentLink() {
  return process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;
}

export function verifyStripeWebhookSignature(params: {
  payload: string;
  signatureHeader: string | null;
  secret: string;
  toleranceSeconds?: number;
}) {
  const { payload, signatureHeader, secret, toleranceSeconds = 300 } = params;

  if (!signatureHeader) {
    return false;
  }

  const fragments = signatureHeader.split(",").map((part) => part.trim());
  const timestampPart = fragments.find((part) => part.startsWith("t="));
  const signatureParts = fragments.filter((part) => part.startsWith("v1="));

  if (!timestampPart || signatureParts.length === 0) {
    return false;
  }

  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp)) {
    return false;
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSeconds > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expected = createHmac("sha256", secret).update(signedPayload, "utf8").digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  return signatureParts.some((part) => {
    const candidate = part.slice(3);
    if (candidate.length !== expected.length) {
      return false;
    }

    try {
      return timingSafeEqual(Buffer.from(candidate, "hex"), expectedBuffer);
    } catch {
      return false;
    }
  });
}

export function extractCustomerEmail(event: StripeWebhookEvent) {
  const object = event.data?.object;
  const direct = object?.customer_email;
  const nested = object?.customer_details?.email;
  return (nested || direct || "").trim().toLowerCase();
}
