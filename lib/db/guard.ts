import { and, eq, isNull } from "drizzle-orm";

export const orgScopeWhere = <T extends { organizationId: unknown }>(table: T, orgId: string) => {
  return and(eq((table as { organizationId: any }).organizationId, orgId));
};

export const softDeleteFilter = <T extends { deletedAt: any }>(table: T) => {
  return isNull((table as any).deletedAt);
};
