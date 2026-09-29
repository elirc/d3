import { and, isNotNull, lt } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizations, organizationMemberships, organizationInvitations, apiKeys } from "@/lib/db/schema";

export const hardDeleteScheduled = async () => {
  const threshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  await db.delete(organizationInvitations).where(
    and(isNotNull(organizationInvitations.deletedAt), lt(organizationInvitations.deletedAt, threshold))
  );
  await db.delete(organizationMemberships).where(
    and(isNotNull(organizationMemberships.deletedAt), lt(organizationMemberships.deletedAt, threshold))
  );
  await db.delete(apiKeys).where(
    and(isNotNull(apiKeys.deletedAt), lt(apiKeys.deletedAt, threshold))
  );
  await db.delete(organizations).where(
    and(isNotNull(organizations.deletedAt), lt(organizations.deletedAt, threshold))
  );
};
