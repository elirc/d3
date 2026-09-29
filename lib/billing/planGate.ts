import { canConsumeUnits, getPlanLimits } from "@/lib/billing/limits";

export interface PlanGateResult {
  allowed: boolean;
  message?: string;
}

export const checkFeature = async (organizationId: string, feature: "apiKeys" | "auditExport" | "usageView") => {
  const limits = await getPlanLimits(organizationId);
  if (feature === "apiKeys" && !limits.features.apiKeys) {
    return { allowed: false, message: "Upgrade required to manage API keys." } satisfies PlanGateResult;
  }
  if (feature === "auditExport" && !limits.features.auditExport) {
    return { allowed: false, message: "Upgrade required to export audit logs." } satisfies PlanGateResult;
  }
  return { allowed: true };
};

export const checkUsageCapacity = async (organizationId: string, unit: "apiCalls" | "seats" | "storageMb", delta: number) => {
  const allowed = await canConsumeUnits(organizationId, unit, delta);
  if (allowed) return { allowed: true };
  return { allowed: false, message: "Usage limit reached. Upgrade plan to continue." };
};

export const getFeatureFlags = async (organizationId: string) => {
  const limits = await getPlanLimits(organizationId);
  return limits.features;
};
