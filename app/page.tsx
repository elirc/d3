import Link from "next/link";

export default function HomePage() {
  return (
    <main className="panel animate-fade-up p-8">
      <h1 className="font-display text-3xl font-bold">Multi-tenant SaaS starter</h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Organization auth, RBAC, fine-grained permission checks, Stripe billing, audit log, API key management, and usage metering
        scaffolding. Replace provider keys and add endpoint integrations to run in production.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/signin" className="rounded-lg bg-accent-500 px-4 py-2">
          Sign in
        </Link>
        <Link href="/dashboard" className="rounded-lg border border-white/20 px-4 py-2">
          Open dashboard
        </Link>
      </div>
    </main>
  );
}
