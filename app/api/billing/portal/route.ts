import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { canPerformAction } from "@/lib/rbac/permissions";
import { createBillingPortalSession } from "@/lib/services/billing";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canManage = await canPerformAction({ organizationId, userId: session.user.id, action: "manage_billing", resource: "billing" });
  if (!canManage) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const url = await createBillingPortalSession(organizationId, session.user.id, process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
  return NextResponse.json({ url });
}
