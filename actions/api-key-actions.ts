"use server";

import { withPermission } from "@/lib/rbac/withPermission";
import { createApiKey, revokeApiKey, listApiKeys } from "@/lib/services/apiKeys";
import { apiKeyCreateSchema } from "@/lib/validation/schemas";
import { checkFeature } from "@/lib/billing/planGate";

export const createApiKeyAction = withPermission("manage_api_keys", "apiKey")(
  async (ctx, formData: FormData) => {
    const feature = await checkFeature(ctx.organizationId, "apiKeys");
    if (!feature.allowed) throw new Error(feature.message ?? "PLAN_UPGRADE_REQUIRED");
    const payload = apiKeyCreateSchema.parse({ name: formData.get("name"), scopes: formData.getAll("scopes") });
    return createApiKey(ctx.organizationId, ctx.actorId, payload.name, payload.scopes as ("read" | "write" | "admin")[]);
  }
);

export const revokeApiKeyAction = withPermission("manage_api_keys", "apiKey")(
  async (ctx, formData: FormData) => {
    const keyId = String(formData.get("id"));
    await revokeApiKey(ctx.organizationId, ctx.actorId, keyId);
  }
);

export const listApiKeysAction = withPermission("view", "apiKey")(
  async (ctx) => listApiKeys(ctx.organizationId)
);
