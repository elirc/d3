"use server";

import { withPermission } from "@/lib/rbac/withPermission";
import { changeMemberRole, removeMember, listMembers } from "@/lib/services/members";
import { updateMemberRoleSchema, membershipRemoveSchema } from "@/lib/validation/schemas";

export const listMembersAction = withPermission("view", "member")(
  async (ctx) => {
    return listMembers(ctx.organizationId);
  }
);

export const changeMemberRoleAction = withPermission("manage_members", "member")(
  async (ctx, formData: FormData) => {
    const payload = updateMemberRoleSchema.parse({
      organizationId: ctx.organizationId,
      userId: formData.get("userId"),
      role: formData.get("role")
    });
    await changeMemberRole(ctx.actorId, ctx.organizationId, payload.userId, payload.role);
  }
);

export const removeMemberAction = withPermission("manage_members", "member")(
  async (ctx, formData: FormData) => {
    const payload = membershipRemoveSchema.parse({
      organizationId: ctx.organizationId,
      userId: formData.get("userId")
    });
    await removeMember(ctx.actorId, ctx.organizationId, payload.userId);
  }
);
