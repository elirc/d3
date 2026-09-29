import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import Email from "next-auth/providers/email";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/lib/db/index";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { sendInviteEmail } from "@/lib/services/resend";

export const authConfig: NextAuthConfig = {
  adapter: DrizzleAdapter(db),
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7
  },
  providers: [
    Email({
      from: process.env.RESEND_FROM ?? "SaaS <no-reply@localhost>",
      sendVerificationRequest: async ({ identifier, url }) => {
        await sendInviteEmail(identifier, url, "Sign-in", "recipient");
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      }
      if (token.userId) {
        const actor = await db.query.users.findFirst({
          where: eq(users.id, token.userId),
          columns: { activeOrganizationId: true }
        });
        token.activeOrganizationId = actor?.activeOrganizationId ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        // @ts-expect-error dynamic session extension
        session.user.id = token.userId;
        // @ts-expect-error dynamic session extension
        session.user.activeOrganizationId = token.activeOrganizationId ?? null;
      }
      return session;
    }
  },
  pages: {
    signIn: "/signin",
    error: "/auth/error"
  }
};

export const { auth, handlers, signIn, signOut } = NextAuth(authConfig);

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      activeOrganizationId?: string | null;
    } & Record<string, unknown>;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    activeOrganizationId?: string | null;
  }
}
