import { and, desc, eq, isNull } from "drizzle-orm";
import { orgScopeWhere } from "@/lib/db/guard";
import { db } from "@/lib/db/index";
import {
  permissionOverrides,
  organizationMemberships
} from "@/lib/db/schema";

export type OrgRole = "owner" | "admin" | "member" | "viewer";

export type PermissionResource =
  | "organization"
  | "member"
  | "billing"
  | "apiKey"
  | "invitation"
  | "onboarding"
  | "usage"
  | "auditLog"
  | "subscription"
  | "usageLimit";

export type PermissionAction = "view" | "edit" | "delete" | "invite" | "manage_billing" | "manage_members" | "manage_api_keys";

export interface PermissionInput {
  organizationId: string;
  userId: string;
  action: PermissionAction;
  resource: PermissionResource;
}

const roleRank: Record<OrgRole, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1
};

const basePermissionMatrix: Record<OrgRole, Array<{ resource: PermissionResource; action: PermissionAction }>> = {
  owner: [
    { resource: "organization", action: "view" },
    { resource: "organization", action: "edit" },
    { resource: "organization", action: "delete" },
    { resource: "member", action: "view" },
    { resource: "member", action: "edit" },
    { resource: "member", action: "delete" },
    { resource: "member", action: "manage_members" },
    { resource: "billing", action: "view" },
    { resource: "billing", action: "edit" },
    { resource: "billing", action: "manage_billing" },
    { resource: "apiKey", action: "view" },
    { resource: "apiKey", action: "edit" },
    { resource: "apiKey", action: "delete" },
    { resource: "apiKey", action: "manage_api_keys" },
    { resource: "invitation", action: "view" },
    { resource: "invitation", action: "edit" },
    { resource: "invitation", action: "invite" },
    { resource: "usage", action: "view" },
    { resource: "auditLog", action: "view" },
    { resource: "subscription", action: "view" },
    { resource: "subscription", action: "edit" }
  ],
  admin: [
    { resource: "organization", action: "view" },
    { resource: "organization", action: "edit" },
    { resource: "member", action: "view" },
    { resource: "member", action: "edit" },
    { resource: "member", action: "delete" },
    { resource: "member", action: "manage_members" },
    { resource: "billing", action: "view" },
    { resource: "apiKey", action: "view" },
    { resource: "apiKey", action: "edit" },
    { resource: "apiKey", action: "delete" },
    { resource: "apiKey", action: "manage_api_keys" },
    { resource: "invitation", action: "view" },
    { resource: "invitation", action: "edit" },
    { resource: "invitation", action: "invite" },
    { resource: "usage", action: "view" },
    { resource: "auditLog", action: "view" },
    { resource: "subscription", action: "view" },
    { resource: "subscription", action: "edit" }
  ],
  member: [
    { resource: "organization", action: "view" },
    { resource: "member", action: "view" },
    { resource: "apiKey", action: "view" },
    { resource: "invitation", action: "view" },
    { resource: "usage", action: "view" },
    { resource: "subscription", action: "view" },
    { resource: "billing", action: "view" }
  ],
  viewer: [
    { resource: "organization", action: "view" },
    { resource: "member", action: "view" },
    { resource: "apiKey", action: "view" },
    { resource: "usage", action: "view" }
  ]
};

export const canPerformAction = async ({
  organizationId,
  userId,
  action,
  resource
}: PermissionInput): Promise<boolean> => {
  const membership = await db.query.organizationMemberships.findFirst({
    where: and(orgScopeWhere(organizationMemberships, organizationId), eq(organizationMemberships.userId, userId), isNull(organizationMemberships.deletedAt))
  });

  if (!membership) return false;

  const role = membership.role as OrgRole;
  const base = basePermissionMatrix[role] ?? [];
  const roleAllows = base.some((entry) => entry.action === action && entry.resource === resource);

  const override = await db.query.permissionOverrides.findFirst({
    where: and(
      orgScopeWhere(permissionOverrides, organizationId),
      eq(permissionOverrides.membershipId, membership.id),
      eq(permissionOverrides.action, action),
      eq(permissionOverrides.resource, resource)
    ),
    orderBy: [desc(permissionOverrides.updatedAt)]
  });

  if (override) return override.allowed;
  return roleAllows;
}

export const canManageRole = (actorRole: OrgRole, newRole: OrgRole, targetRole: OrgRole) => {
  if (newRole === "owner") {
    return actorRole === "owner";
  }
  if (targetRole === "owner" && newRole !== "owner") {
    return actorRole === "owner";
  }
  return roleRank[actorRole] > roleRank[targetRole];
};
