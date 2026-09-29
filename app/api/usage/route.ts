import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { getOrCreateCurrentUsageBucket } from "@/lib/services/usage";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });

  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  const bucket = await getOrCreateCurrentUsageBucket(organizationId, periodStart, periodEnd);
  return NextResponse.json(bucket);
}
