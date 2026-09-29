import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { canPerformAction } from "@/lib/rbac/permissions";
import { createCheckoutSession } from "@/lib/services/billing";
import { billingSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const actorOrg = await getActiveOrganizationForActor(session.user.id);
  if (!actorOrg) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canManage = await canPerformAction({ organizationId: actorOrg, userId: session.user.id, action: "manage_billing", resource: "billing" });
  if (!canManage) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const payload = billingSchema.parse({ ...(await req.json()), organizationId: actorOrg ?? undefined });
  const url = await createCheckoutSession(payload.organizationId ?? actorOrg, payload.plan, process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000", session.user.id);
  return NextResponse.json({ url });
}
