import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { db } from "@/lib/db/index";
import { organizations, organizationSubscriptions, stripeWebhookEvents, usageMeters } from "@/lib/db/schema";
import { audit } from "@/lib/services/audit";
import { getOrgUsageSnapshot } from "@/lib/services/usage";

const stripeSecret = process.env.STRIPE_SECRET_KEY;
let stripeClient: Stripe | null = null;

const getStripe = () => {
  if (!stripeSecret) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(stripeSecret, { apiVersion: "2024-11-20" });
  }
  return stripeClient;
}

export const createCheckoutSession = async (organizationId: string, plan: "free" | "pro" | "enterprise", returnUrl: string, userId: string) => {
  const stripe = getStripe();
  if (!stripe) throw new Error("STRIPE_NOT_CONFIGURED");

  const org = await db.query.organizations.findFirst({ where: eq(organizations.id, organizationId) });
  if (!org) throw new Error("ORGANIZATION_NOT_FOUND");

  const priceMap: Record<string, string> = {
    free: process.env.STRIPE_PRICE_FREE ?? "",
    pro: process.env.STRIPE_PRICE_PRO ?? "",
    enterprise: process.env.STRIPE_PRICE_ENTERPRISE ?? ""
  };
  const priceId = priceMap[plan];
  if (!priceId) {
    throw new Error("PLAN_PRICE_NOT_CONFIGURED");
  }

  const customerId = org.stripeCustomerId ?? undefined;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: organizationId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${returnUrl}/dashboard?billing=success`,
    cancel_url: `${returnUrl}/dashboard?billing=cancel`,
    subscription_data: { metadata: { organizationId } }
  });

  if (org.stripeCustomerId === null && session.customer && typeof session.customer === "string") {
    await db.update(organizations).set({ stripeCustomerId: session.customer }).where(eq(organizations.id, organizationId));
  }

  await audit({
    organizationId,
    actorUserId: userId,
    action: "billing_change",
    targetResource: "billing",
    targetId: plan,
    beforeSnapshot: { plan: org.plan },
    afterSnapshot: { plan }
  });

  if (!session.url) throw new Error("CHECKOUT_SESSION_URL_MISSING");
  return session.url;
};

export const createBillingPortalSession = async (organizationId: string, actorUserId: string, returnUrl: string) => {
  const stripe = getStripe();
  if (!stripe) throw new Error("STRIPE_NOT_CONFIGURED");

  const org = await db.query.organizations.findFirst({
    where: eq(organizations.id, organizationId)
  });
  if (!org?.stripeCustomerId) throw new Error("NO_STRIPE_CUSTOMER");

  const portal = await stripe.billingPortal.sessions.create({
    customer: org.stripeCustomerId,
    return_url: `${returnUrl}/dashboard/billing`
  });

  await audit({
    organizationId,
    actorUserId,
    action: "billing_change",
    targetResource: "billing",
    targetId: "portal",
    beforeSnapshot: {},
    afterSnapshot: { portalSessionId: portal.id }
  });
  return portal.url;
};

export const handleStripeWebhookEvent = async (event: Stripe.Event) => {
  const existing = await db.query.stripeWebhookEvents.findFirst({
    where: eq(stripeWebhookEvents.stripeEventId, event.id)
  });
  if (existing) return { idempotent: true };

  await db.insert(stripeWebhookEvents).values({
    stripeEventId: event.id,
    type: event.type,
    payload: event as unknown as Record<string, unknown>,
    status: "received"
  });

  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
    const sub = event.data.object as Stripe.Subscription;
    const organizationId = sub.metadata?.organizationId;
    if (!organizationId) {
      await db.update(stripeWebhookEvents).set({ status: "ignored", processedAt: new Date() }).where(eq(stripeWebhookEvents.stripeEventId, event.id));
      return { ignored: true };
    }

    await db
      .insert(organizationSubscriptions)
      .values({
        organizationId,
        stripeCustomerId: sub.customer as string,
        stripeSubscriptionId: sub.id,
        plan: sub.items.data[0]?.plan.nickname === "enterprise" ? "enterprise" : sub.items.data[0]?.plan.nickname === "pro" ? "pro" : "free",
        status: sub.status,
        currentPeriodStart: new Date((sub.current_period_start ?? 0) * 1000),
        currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
        seats: 0,
        mrr: Math.round((sub.items.data[0]?.price.unit_amount ?? 0) / 100)
      })
      .onConflictDoUpdate({
        target: organizationSubscriptions.stripeSubscriptionId,
        set: {
          status: sub.status,
          currentPeriodStart: new Date((sub.current_period_start ?? 0) * 1000),
          currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
          plan: sub.items.data[0]?.plan.nickname === "enterprise" ? "enterprise" : sub.items.data[0]?.plan.nickname === "pro" ? "pro" : "free",
          mrr: Math.round((sub.items.data[0]?.price.unit_amount ?? 0) / 100),
          updatedAt: new Date()
        }
      });
  }

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    await db
      .delete(organizationSubscriptions)
      .where(eq(organizationSubscriptions.stripeSubscriptionId, sub.id));
  }

  await db.update(stripeWebhookEvents).set({ status: "processed", processedAt: new Date() }).where(eq(stripeWebhookEvents.stripeEventId, event.id));
  return { ok: true };
};

export const flushUsageToStripe = async (billingPeriodStart: Date, billingPeriodEnd: Date) => {
  const stripe = getStripe();
  if (!stripe) return;
  const usageRows = await getOrgUsageSnapshot(billingPeriodStart, billingPeriodEnd);
  for (const row of usageRows) {
    if (!row.stripeCustomerId) continue;
    await stripe.billing.meterEvents.create({
      event_name: process.env.STRIPE_METERED_API_USAGE_EVENT ?? "api_calls",
      payload: { 
        stripe_customer_id: row.stripeCustomerId,
        value: row.apiCalls,
        timestamp: row.periodEnd.toISOString()
      }
    });
    await stripe.billing.meterEvents.create({
      event_name: process.env.STRIPE_METERED_SEATS_EVENT ?? "seat_count",
      payload: {
        stripe_customer_id: row.stripeCustomerId,
        value: row.seats,
        timestamp: row.periodEnd.toISOString()
      }
    });
    await stripe.billing.meterEvents.create({
      event_name: process.env.STRIPE_METERED_STORAGE_EVENT ?? "storage_mb",
      payload: {
        stripe_customer_id: row.stripeCustomerId,
        value: row.storageMb,
        timestamp: row.periodEnd.toISOString()
      }
    });
    await db.update(usageMeters).set({ reportedToStripeAt: new Date() }).where(eq(usageMeters.id, row.usageMeterId));
  }
};
