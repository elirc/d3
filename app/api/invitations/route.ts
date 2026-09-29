import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createInvitation, acceptInvitation } from "@/lib/services/invitations";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { acceptInviteSchema, inviteMemberSchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const session = await auth();
  if (!token || !session?.user?.id || !session.user?.email) return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  const payload = acceptInviteSchema.parse({ token });
  await acceptInvitation(payload.token, session.user.id, session.user.email);
  return NextResponse.redirect(new URL("/onboarding", req.url));
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const organizationId = await getActiveOrganizationForActor(session.user.id);
  if (!organizationId) return NextResponse.json({ error: "NO_ACTIVE_ORGANIZATION" }, { status: 400 });

  const input = inviteMemberSchema.parse(await req.json());
  const result = await createInvitation(session.user.id, organizationId, input.email, input.role);
  return NextResponse.json(result);
}
