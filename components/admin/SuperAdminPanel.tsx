import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizationMemberships, organizationSubscriptions, organizations } from "@/lib/db/schema";

export const getAdminOverview = async () => {
  const orgRows = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      plan: organizations.plan,
      createdAt: organizations.createdAt,
      status: organizations.status,
      seatCount: sql<number>`coalesce(count(distinct ${organizationMemberships.id}), 0)`,
      mrrCents: sql<number>`coalesce(max(${organizationSubscriptions.mrr}), 0)`
    })
    .from(organizations)
    .leftJoin(
      organizationMemberships,
      and(eq(organizationMemberships.organizationId, organizations.id), isNull(organizationMemberships.deletedAt))
    )
    .leftJoin(organizationSubscriptions, eq(organizationSubscriptions.organizationId, organizations.id))
    .groupBy(
      organizations.id,
      organizations.name,
      organizations.plan,
      organizations.createdAt,
      organizations.status
    )
    .orderBy(asc(organizations.createdAt));

  return (
    <div className="grid gap-2">
      {orgRows.map((org) => (
        <div key={org.id} className="rounded border border-white/10 p-3">
          <div className="flex items-center justify-between">
            <div>{org.name}</div>
            <div className="flex gap-3 text-xs text-slate-300">
              <span>{org.plan}</span>
              <span>{org.seatCount} seats</span>
              <span>${(Number(org.mrrCents) / 100).toFixed(2)} MRR</span>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {org.id} • {org.status} • created {new Date(org.createdAt ?? "").toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
};
