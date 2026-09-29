import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizations, usageMeters } from "@/lib/db/schema";

export const planLimits = {
  free: {
    apiCalls: 10_000,
    seats: 5,
    storageMb: 1024,
    features: {
      apiKeys: false,
      usageView: true,
      auditExport: false
    }
  },
  pro: {
    apiCalls: 200_000,
    seats: 20,
    storageMb: 100_000,
    features: {
      apiKeys: true,
      usageView: true,
      auditExport: true
    }
  },
  enterprise: {
    apiCalls: 999_999_999,
    seats: 999_999_999,
    storageMb: 5_000_000,
    features: {
      apiKeys: true,
      usageView: true,
      auditExport: true
    }
  }
} as const;

export const getPlanLimits = async (organizationId: string) => {
  const org = await db.query.organizations.findFirst({
    where: eq(organizations.id, organizationId),
    columns: { plan: true }
  });
  const plan = (org?.plan as keyof typeof planLimits) ?? "free";
  return planLimits[plan];
};

export const canConsumeUnits = async (organizationId: string, unit: keyof Pick<typeof planLimits.free, "apiCalls" | "seats" | "storageMb">, amount: number) => {
  const limits = await getPlanLimits(organizationId);
  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  const latestUsage = await db
    .select({ value: unit === "apiCalls" ? usageMeters.apiCalls : unit === "seats" ? usageMeters.seats : usageMeters.storageMb })
    .from(usageMeters)
    .where(and(eq(usageMeters.organizationId, organizationId), eq(usageMeters.periodStart, periodStart), eq(usageMeters.periodEnd, periodEnd)))
    .limit(1);

  const value = Number((latestUsage[0] as { value: string | number | null } | undefined)?.value ?? 0);
  const threshold = unit === "apiCalls" ? limits.apiCalls : unit === "seats" ? limits.seats : limits.storageMb;
  return value + amount <= threshold;
};
