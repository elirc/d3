import { NextResponse } from "next/server";
import { canPerformAction } from "@/lib/rbac/permissions";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { changeMemberRole, removeMember } from "@/lib/services/members";

export async function PATCH(req: Request, { params }: { params: { userId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canManage = await canPerformAction({ organizationId, userId: session.user.id, action: "manage_members", resource: "member" });
  if (!canManage) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  if (!body?.role) return NextResponse.json({ error: "ROLE_MISSING" }, { status: 400 });
  if (params.userId === session.user.id) return NextResponse.json({ error: "SELF_MODIFY_FORBIDDEN" }, { status: 400 });
  await changeMemberRole(session.user.id, organizationId, params.userId, body.role);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { userId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canManage = await canPerformAction({ organizationId, userId: session.user.id, action: "manage_members", resource: "member" });
  if (!canManage) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  if (params.userId === session.user.id) return NextResponse.json({ error: "SELF_REMOVE_FORBIDDEN" }, { status: 400 });
  await removeMember(session.user.id, organizationId, params.userId);
  return NextResponse.json({ ok: true });
}
