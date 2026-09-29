import { NextResponse } from "next/server";
import { isSuperAdminEmail } from "@/app/admin/page.constants";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/index";
import { impersonationSessions } from "@/lib/db/schema";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!isSuperAdminEmail(session.user.email)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  if (!body?.organizationId || typeof body.organizationId !== "string") {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }

  const [created] = await db.insert(impersonationSessions).values({
    adminUserId: session.user.id,
    organizationId: body.organizationId,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    reason: typeof body.reason === "string" ? body.reason : null
  });
  return NextResponse.json(created);
}
