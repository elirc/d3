"use server";

import { withPermission } from "@/lib/rbac/withPermission";
import { acceptInvitation, createInvitation } from "@/lib/services/invitations";
import { acceptInviteSchema, inviteMemberSchema } from "@/lib/validation/schemas";
import { auth } from "@/lib/auth";

export const createInvitationAction = withPermission("invite", "invitation")(
  async (ctx, formData: FormData) => {
    const payload = inviteMemberSchema.parse({
      email: formData.get("email"),
      role: formData.get("role")
    });
    return createInvitation(ctx.actorId, ctx.organizationId, payload.email, payload.role as "owner" | "admin" | "member" | "viewer");
  }
);

export const acceptInvitationAction = async (_prev: unknown, formData: FormData) => {
  const session = await auth();
  if (!session?.user?.email) throw new Error("UNAUTHENTICATED");
  const payload = acceptInviteSchema.parse({ token: formData.get("token") });
  return acceptInvitation(payload.token, session.user.id, session.user.email);
};
