import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { canPerformAction } from "@/lib/rbac/permissions";
import { revokeApiKey } from "@/lib/services/apiKeys";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await req.json();
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canWrite = await canPerformAction({ organizationId, userId: session.user.id, action: "manage_api_keys", resource: "apiKey" });
  if (!canWrite) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  await revokeApiKey(organizationId, session.user.id, body.id);
  return NextResponse.json({ ok: true });
}
