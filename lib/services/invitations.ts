import { randomUUID } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizationInvitations, organizationMemberships, organizations } from "@/lib/db/schema";
import { canPerformAction, PermissionAction, PermissionResource } from "@/lib/rbac/permissions";
import { sendInviteEmail } from "@/lib/services/resend";
import { audit } from "@/lib/services/audit";

const invitationSecret = new TextEncoder().encode(process.env.INVITATION_TOKEN_SECRET ?? "dev-secret");

export const createInvitationToken = async (params: {
  organizationId: string;
  email: string;
  role: string;
}) => {
  const jti = randomUUID();
  const token = await new SignJWT({
    orgId: params.organizationId,
    email: params.email,
    role: params.role,
    jti
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .setSubject(params.email)
    .sign(invitationSecret);
  return { token, jti };
};

export const verifyInvitationToken = async (token: string) => {
  const { payload } = await jwtVerify(token, invitationSecret);
  if (typeof payload.orgId !== "string" || typeof payload.email !== "string" || typeof payload.role !== "string" || typeof payload.jti !== "string") {
    throw new Error("INVALID_INVITATION_TOKEN");
  }
  if (!["owner", "admin", "member", "viewer"].includes(payload.role)) {
    throw new Error("INVALID_INVITATION_TOKEN");
  }
  return {
    orgId: payload.orgId,
    email: payload.email,
    role: payload.role,
    jti: payload.jti
  };
};

export const createInvitation = async (actorUserId: string, organizationId: string, email: string, role: "member" | "admin" | "viewer") => {
  const canInvite = await canPerformAction({
    organizationId,
    userId: actorUserId,
    action: "invite" as PermissionAction,
    resource: "invitation" as PermissionResource
  });
  if (!canInvite) throw new Error("FORBIDDEN");

  const { token, jti } = await createInvitationToken({ organizationId, email, role });
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await db.insert(organizationInvitations).values({
    organizationId,
    email,
    invitedByUserId: actorUserId,
    role,
    tokenJti: jti,
    expiresAt,
    status: "pending"
  });

  const organization = await db.query.organizations.findFirst({
    where: eq(organizations.id, organizationId),
    columns: { name: true, slug: true }
  });

  if (organization) {
    await sendInviteEmail(email, token, organization.name, role);
  }

  await audit({
    organizationId,
    actorUserId,
    action: "invite",
    targetResource: "invitation",
    targetId: jti,
    beforeSnapshot: null,
    afterSnapshot: { email, role }
  });

  return { token, expiresAt };
};

export const acceptInvitation = async (token: string, userId: string, email: string) => {
  const verified = await verifyInvitationToken(token);
  if (verified.email.toLowerCase() !== email.toLowerCase()) {
    throw new Error("TOKEN_EMAIL_MISMATCH");
  }

  const invite = await db.query.organizationInvitations.findFirst({
    where: and(
      eq(organizationInvitations.tokenJti, verified.jti),
      eq(organizationInvitations.email, verified.email),
      eq(organizationInvitations.organizationId, verified.orgId),
      eq(organizationInvitations.status, "pending")
    )
  });

  if (!invite) throw new Error("INVITATION_NOT_FOUND");
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    throw new Error("INVITATION_EXPIRED");
  }

  const existingMembership = await db.query.organizationMemberships.findFirst({
    where: and(eq(organizationMemberships.organizationId, invite.organizationId), eq(organizationMemberships.userId, userId), isNull(organizationMemberships.deletedAt))
  });
  if (existingMembership) {
    await db.update(organizationInvitations).set({ status: "accepted", acceptedAt: new Date() }).where(eq(organizationInvitations.id, invite.id));
    await db.update(users).set({ activeOrganizationId: invite.organizationId }).where(eq(users.id, userId));
    return invite.organizationId;
  }

  await db.insert(organizationMemberships).values({
    organizationId: invite.organizationId,
    userId,
    role: invite.role,
    joinedAt: new Date()
  });
  await db.update(organizationInvitations).set({ status: "accepted", acceptedAt: new Date() }).where(eq(organizationInvitations.id, invite.id));
  await db.update(users).set({ activeOrganizationId: invite.organizationId }).where(eq(users.id, userId));

  await audit({
    organizationId: invite.organizationId,
    actorUserId: userId,
    action: "invite",
    targetResource: "member",
    targetId: userId,
    beforeSnapshot: null,
    afterSnapshot: { organizationId: invite.organizationId, role: invite.role }
  });

  return invite.organizationId;
};
