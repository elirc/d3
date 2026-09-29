import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { acceptInvitation } from "@/lib/services/invitations";

export async function GET(_request: Request, { params }: { params: { token: string } }) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.redirect(new URL(`/signin?next=/api/invitations/${encodeURIComponent(params.token)}`, process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"));
  }
  await acceptInvitation(params.token, session.user.id, session.user.email);
  return NextResponse.redirect(new URL("/dashboard", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"));
}
