import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createOrganization, listOrganizationsForUser } from "@/lib/services/organizations";
import { orgCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const rows = await listOrganizationsForUser(session.user.id);
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const payload = orgCreateSchema.parse(await request.json());
  const id = await createOrganization(session.user.id, payload);
  return NextResponse.json({ id }, { status: 201 });
}
