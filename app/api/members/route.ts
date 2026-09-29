import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { listMembers } from "@/lib/services/members";
import { canPerformAction } from "@/lib/rbac/permissions";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canRead = await canPerformAction({ organizationId, userId: session.user.id, action: "view", resource: "member" });
  if (!canRead) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const members = await listMembers(organizationId);
  return NextResponse.json(members);
}
