import { NextResponse } from "next/server";

import { recordPaidCustomer } from "@/lib/db";
import { extractCustomerEmail, type StripeWebhookEvent, verifyStripeWebhookSignature } from "@/lib/lemonsqueezy";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json(
      {
        error: "STRIPE_WEBHOOK_SECRET is not configured."
      },
      { status: 500 }
    );
  }

  const verified = verifyStripeWebhookSignature({
    payload: rawBody,
    signatureHeader: signature,
    secret: webhookSecret
  });

  if (!verified) {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Malformed webhook payload." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const email = extractCustomerEmail(event);
    const providerEventId = event.id || event.data?.object?.id;

    if (email && providerEventId) {
      await recordPaidCustomer({
        email,
        provider: "stripe",
        providerEventId
      });
    }
  }

  return NextResponse.json({ received: true });
}
