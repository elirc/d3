import { db } from "@/lib/db/index";
import { auditEvents } from "@/lib/db/schema";

export interface AuditInput {
  organizationId: string;
  actorUserId: string | null;
  action:
    | "create"
    | "update"
    | "delete"
    | "login"
    | "logout"
    | "invite"
    | "membership_change"
    | "billing_change"
    | "api_key_change"
    | "impersonation";
  targetResource: string;
  targetId: string | null;
  beforeSnapshot: unknown;
  afterSnapshot: unknown;
  ipAddress?: string;
}

export const audit = async (input: AuditInput) => {
  await db.insert(auditEvents).values({
    ...input,
    actorUserId: input.actorUserId,
    targetId: input.targetId ?? undefined,
    ipAddress: input.ipAddress,
    beforeSnapshot: input.beforeSnapshot ? JSON.parse(JSON.stringify(input.beforeSnapshot)) : null,
    afterSnapshot: input.afterSnapshot ? JSON.parse(JSON.stringify(input.afterSnapshot)) : null
  });
};

export const listAuditEvents = async (organizationId: string, filters?: { action?: string; from?: Date; to?: Date }) => {
  const result = await db.query.auditEvents.findMany({
    where: (events, { eq, and, gte, lte }) => {
      const clauses = [eq(events.organizationId, organizationId)];
      if (filters?.action) clauses.push(eq(events.action, filters.action));
      if (filters?.from) clauses.push(gte(events.createdAt, filters.from));
      if (filters?.to) clauses.push(lte(events.createdAt, filters.to));
      return and(...clauses);
    },
    orderBy: (events, { desc }) => [desc(events.createdAt)]
  });
  return result;
};
