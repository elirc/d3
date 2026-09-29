import "@/app/globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Multi-tenant SaaS Starter",
  description: "Organization auth, RBAC, billing, audit, and api keys scaffold."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-6">
          <header className="panel flex items-center justify-between px-6 py-4">
            <Link href="/" className="font-display text-lg font-bold tracking-wide">
              SaaS Starter
            </Link>
            <nav className="flex items-center gap-5 text-sm">
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/admin">Admin</Link>
              <Link href="/onboarding">Onboarding</Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
