import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizations, usageEvents, usageMeters } from "@/lib/db/schema";

export const recordUsage = async (organizationId: string, route: string, unit: "api_calls" | "storage_mb" | "seats", quantity = 1, actorUserId?: string) => {
  await db.insert(usageEvents).values({
    organizationId,
    actorUserId,
    route,
    unit,
    quantity,
    measuredAt: new Date()
  });
};

export const getOrCreateCurrentUsageBucket = async (organizationId: string, periodStart: Date, periodEnd: Date) => {
  const existing = await db.query.usageMeters.findFirst({
    where: and(
      eq(usageMeters.organizationId, organizationId),
      eq(usageMeters.periodStart, periodStart),
      eq(usageMeters.periodEnd, periodEnd)
    )
  });
  if (existing) return existing;

  const [created] = await db
    .insert(usageMeters)
    .values({
      organizationId,
      periodStart,
      periodEnd,
      apiCalls: 0,
      seats: 0,
      storageMb: 0
    })
    .returning();
  if (!created) throw new Error("USAGE_BUCKET_CREATE_FAILED");
  return created;
};

export const aggregateUsageFromEvents = async (bucketId: string, organizationId: string, periodStart: Date, periodEnd: Date) => {
  const grouped = await db
    .select({
      apiCalls: sql<number>`coalesce(sum(case when unit='api_calls' then quantity else 0 end),0)`,
      seats: sql<number>`coalesce(sum(case when unit='seats' then quantity else 0 end),0)`,
      storageMb: sql<number>`coalesce(sum(case when unit='storage_mb' then quantity else 0 end),0)`
    })
    .from(usageEvents)
    .where(and(eq(usageEvents.organizationId, organizationId), gte(usageEvents.measuredAt, periodStart), lte(usageEvents.measuredAt, periodEnd)));

  await db
    .update(usageMeters)
    .set({
      apiCalls: Number(grouped[0]?.apiCalls ?? 0),
      seats: Number(grouped[0]?.seats ?? 0),
      storageMb: Number(grouped[0]?.storageMb ?? 0)
    })
    .where(eq(usageMeters.id, bucketId));

  return grouped[0];
};

export const getOrgUsageSnapshot = async (periodStart: Date, periodEnd: Date) => {
  return db
    .select({
      organizationId: usageMeters.organizationId,
      usageMeterId: usageMeters.id,
      periodStart: usageMeters.periodStart,
      periodEnd: usageMeters.periodEnd,
      apiCalls: usageMeters.apiCalls,
      seats: usageMeters.seats,
      storageMb: usageMeters.storageMb,
      stripeCustomerId: organizations.stripeCustomerId
    })
    .from(usageMeters)
    .innerJoin(organizations, eq(usageMeters.organizationId, organizations.id))
    .where(and(eq(usageMeters.periodStart, periodStart), eq(usageMeters.periodEnd, periodEnd)));
};
