import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { canPerformAction } from "@/lib/rbac/permissions";
import { listAuditEvents } from "@/lib/services/audit";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });

  const canRead = await canPerformAction({ organizationId, userId: session.user.id, resource: "auditLog", action: "view" });
  if (!canRead) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const action = url.searchParams.get("action") || undefined;
  const data = await listAuditEvents(organizationId, { action, from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined });
  return NextResponse.json(data);
}
