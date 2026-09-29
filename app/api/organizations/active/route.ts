import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { setActiveOrganizationForUser } from "@/lib/services/organizations";
import { setActiveOrgSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const payload = setActiveOrgSchema.parse(await request.json());
  await setActiveOrganizationForUser(session.user.id, payload.organizationId);
  return NextResponse.json({ ok: true });
}
