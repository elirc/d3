import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { isSuperAdminEmail } from "@/app/admin/page.constants";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/index";
import { organizations } from "@/lib/db/schema";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!isSuperAdminEmail(session.user.email)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const rows = await db.query.organizations.findMany({
    with: {
      subscriptions: true
    },
    columns: {
      id: true,
      name: true,
      plan: true,
      createdAt: true,
      status: true
    },
    orderBy: (orgs, { desc }) => [desc(orgs.createdAt)]
  });
  return NextResponse.json(rows);
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!isSuperAdminEmail(session.user.email)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json();
  const { organizationId, plan } = body;
  if (!organizationId || typeof organizationId !== "string" || !plan || typeof plan !== "string") {
    return NextResponse.json({ error: "INVALID_PAYLOAD" }, { status: 400 });
  }
  const allowedPlans = ["free", "pro", "enterprise"] as const;
  if (!allowedPlans.includes(plan)) return NextResponse.json({ error: "INVALID_PLAN" }, { status: 400 });
  await db.update(organizations).set({ plan }).where(eq(organizations.id, organizationId));
  return NextResponse.json({ ok: true, plan });
}
