"use server";

import { withPermission } from "@/lib/rbac/withPermission";
import { createCheckoutSession, createBillingPortalSession } from "@/lib/services/billing";
import { billingSchema } from "@/lib/validation/schemas";

export const checkoutBillingSession = withPermission("manage_billing", "billing")(
  async (ctx, formData: FormData) => {
    const { plan } = billingSchema.parse({
      plan: formData.get("plan"),
      organizationId: formData.get("organizationId") ?? ctx.organizationId
    });
    return createCheckoutSession(ctx.organizationId, plan, process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000", ctx.actorId);
  }
);

export const openBillingPortalAction = withPermission("manage_billing", "billing")(
  async (ctx) => {
    return createBillingPortalSession(ctx.organizationId, ctx.actorId, process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
  }
);
