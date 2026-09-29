import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { isSuperAdminEmail } from "@/lib/security/super-admin";

const protectedRoutes = [
  "/dashboard",
  "/admin",
  "/onboarding",
  "/api/api-keys",
  "/api/audit",
  "/api/billing",
  "/api/invitations",
  "/api/members",
  "/api/organizations",
  "/api/usage",
  "/api/admin"
];

export default auth(async function middleware(req: NextRequest) {
  const session = req.auth;
  const pathname = req.nextUrl.pathname;
  const isProtected = protectedRoutes.some((route) => pathname.startsWith(route));
  const isWebhook = req.nextUrl.pathname.startsWith("/api/billing/webhook");
  const isInvitationCallback = pathname.startsWith("/api/invitations/");
  if (isWebhook) return NextResponse.next();
  if (isInvitationCallback) return NextResponse.next();
  if (!isProtected) return NextResponse.next();

  if (!session?.user) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/signin", req.url));
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const email = session.user.email ?? "";
    if (!isSuperAdminEmail(email)) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  const activeOrg = await getActiveOrganizationForActor(session.user.id);
  if (!activeOrg) return NextResponse.redirect(new URL("/onboarding", req.url));

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/onboarding/:path*", "/api/:path*"]
};
