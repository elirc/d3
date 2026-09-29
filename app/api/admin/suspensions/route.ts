import { NextResponse } from "next/server";
import { isSuperAdminEmail } from "@/app/admin/page.constants";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/index";
import { organizations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!isSuperAdminEmail(session.user.email)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = await req.json();
  const allowedStatus = ["active", "suspended", "deleted"] as const;
  if (
    !body?.organizationId ||
    typeof body.organizationId !== "string" ||
    typeof body.status !== "string" ||
    !allowedStatus.includes(body.status)
  ) {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }
  await db.update(organizations).set({ status: body.status }).where(eq(organizations.id, body.organizationId));
  return NextResponse.json({ ok: true });
};
