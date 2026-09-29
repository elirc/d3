import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { createApiKey, listApiKeys } from "@/lib/services/apiKeys";
import { canPerformAction } from "@/lib/rbac/permissions";
import { apiKeyCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canRead = await canPerformAction({ organizationId, userId: session.user.id, action: "view", resource: "apiKey" });
  if (!canRead) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  return NextResponse.json(await listApiKeys(organizationId));
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });
  const canWrite = await canPerformAction({ organizationId, userId: session.user.id, action: "manage_api_keys", resource: "apiKey" });
  if (!canWrite) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const payload = await req.json();
  const parsed = apiKeyCreateSchema.parse(payload);
  const result = await createApiKey(organizationId, session.user.id, parsed.name, parsed.scopes);
  return NextResponse.json(result);
}
