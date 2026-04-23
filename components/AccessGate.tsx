"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function AccessGate() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  async function unlockDashboard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Unable to confirm purchase.");
      }

      setMessage({ type: "success", text: "Access unlocked. Reloading dashboard..." });
      window.location.reload();
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to confirm purchase."
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Unlock Team Standup Analyzer</CardTitle>
        <CardDescription>
          Access is gated at $12/month. After checkout, confirm the purchase email to set your secure access cookie.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <a
          href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-teal-400 px-4 text-base font-semibold text-slate-950 transition hover:bg-teal-300"
          target="_blank"
          rel="noreferrer"
        >
          Buy access for $12/month
        </a>

        <form className="space-y-3" onSubmit={unlockDashboard}>
          <Input
            type="email"
            placeholder="your-work-email@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Button type="submit" variant="secondary" disabled={loading}>
            {loading ? "Verifying purchase..." : "I already purchased"}
          </Button>
        </form>

        {message ? (
          <p className={`text-sm ${message.type === "error" ? "text-rose-400" : "text-teal-300"}`}>{message.text}</p>
        ) : null}

        <p className="text-xs text-slate-400">
          Need help? Configure Stripe to send `checkout.session.completed` webhooks to
          ` /api/webhooks/lemonsqueezy ` so purchase access syncs automatically.
        </p>

        <Link href="/" className="text-sm text-slate-300 underline underline-offset-4 hover:text-slate-100">
          Back to product overview
        </Link>
      </CardContent>
    </Card>
  );
}
