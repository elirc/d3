import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizationMemberships, organizations, users, permissionOverrides } from "@/lib/db/schema";
import { canManageRole, OrgRole } from "@/lib/rbac/permissions";
import { orgScopeWhere } from "@/lib/db/guard";
import { audit } from "@/lib/services/audit";

export interface MemberInvitePayload {
  email: string;
  role: OrgRole;
}

export const listMembers = async (organizationId: string) => {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: organizationMemberships.role,
      joinedAt: organizationMemberships.joinedAt,
      lastActiveAt: organizationMemberships.lastActiveAt
    })
    .from(organizationMemberships)
    .innerJoin(users, eq(users.id, organizationMemberships.userId))
    .innerJoin(organizations, and(eq(organizationMemberships.organizationId, organizations.id), isNull(organizations.deletedAt)))
    .where(and(orgScopeWhere(organizationMemberships, organizationId), isNull(organizationMemberships.deletedAt)))
    .orderBy(desc(organizationMemberships.joinedAt));
  return rows;
};

export const getUserRoleInOrganization = async (organizationId: string, userId: string): Promise<OrgRole | null> => {
  const member = await db.query.organizationMemberships.findFirst({
    where: and(orgScopeWhere(organizationMemberships, organizationId), eq(organizationMemberships.userId, userId), isNull(organizationMemberships.deletedAt))
  });
  return member?.role as OrgRole | null;
};

export const changeMemberRole = async (
  actorUserId: string,
  organizationId: string,
  targetUserId: string,
  newRole: OrgRole
) => {
  const actor = await getUserRoleInOrganization(organizationId, actorUserId);
  if (!actor) throw new Error("ACTOR_NOT_MEMBER");
  const target = await getUserRoleInOrganization(organizationId, targetUserId);
  if (!target) throw new Error("TARGET_NOT_MEMBER");
  if (!canManageRole(actor, newRole, target)) throw new Error("FORBIDDEN");

  const before = { role: target };
  const [updated] = await db
    .update(organizationMemberships)
    .set({ role: newRole, updatedAt: new Date() })
    .where(and(orgScopeWhere(organizationMemberships, organizationId), eq(organizationMemberships.userId, targetUserId)))
    .returning({ userId: organizationMemberships.userId, role: organizationMemberships.role });

  if (!updated) throw new Error("MEMBERSHIP_NOT_FOUND");
  await audit({
    organizationId,
    actorUserId,
    action: "membership_change",
    targetResource: "member",
    targetId: targetUserId,
    beforeSnapshot: before,
    afterSnapshot: { role: updated.role }
  });
  return updated;
};

export const removeMember = async (actorUserId: string, organizationId: string, targetUserId: string) => {
  const actorRole = await getUserRoleInOrganization(organizationId, actorUserId);
  if (!actorRole || actorRole === "viewer" || actorRole === "member") {
    throw new Error("FORBIDDEN");
  }

  const targetRole = await getUserRoleInOrganization(organizationId, targetUserId);
  if (targetRole === "owner") {
    throw new Error("CANNOT_REMOVE_OWNER");
  }

  const target = await db.query.organizationMemberships.findFirst({
    where: and(orgScopeWhere(organizationMemberships, organizationId), eq(organizationMemberships.userId, targetUserId), isNull(organizationMemberships.deletedAt))
  });
  if (!target) {
    throw new Error("TARGET_NOT_FOUND");
  }

  await db
    .update(organizationMemberships)
    .set({ deletedAt: new Date() })
    .where(and(orgScopeWhere(organizationMemberships, organizationId), eq(organizationMemberships.userId, targetUserId), isNull(organizationMemberships.deletedAt)));

  await db
    .update(permissionOverrides)
    .set({ updatedAt: new Date() })
    .where(and(orgScopeWhere(permissionOverrides, organizationId), eq(permissionOverrides.membershipId, target.id)));

  await db
    .update(users)
    .set({ activeOrganizationId: null })
    .where(eq(users.id, targetUserId));

  await audit({
    organizationId,
    actorUserId,
    action: "membership_change",
    targetResource: "member",
    targetId: targetUserId,
    beforeSnapshot: { role: targetRole },
    afterSnapshot: { deletedAt: new Date().toISOString() }
  });
};
