import { headers } from "next/headers";
import Stripe from "stripe";
import { handleStripeWebhookEvent } from "@/lib/services/billing";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-11-20" })
  : null;

export async function POST(req: Request) {
  if (!stripe) return new Response("Stripe not configured", { status: 501 });
  const signature = (await headers()).get("stripe-signature");
  if (!signature) return new Response("Missing stripe-signature", { status: 400 });
  const payload = await req.text();
  try {
    const event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET ?? "dev");
    const result = await handleStripeWebhookEvent(event);
    return Response.json(result);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
}
