import { auth } from "@/lib/auth";
import { isSuperAdminEmail } from "@/app/admin/page.constants";
import { getAdminOverview } from "@/components/admin/SuperAdminPanel";

export default async function AdminPage() {
  const session = await auth();
  if (!isSuperAdminEmail(session?.user?.email)) {
    return <main className="panel p-6">Admin access is restricted to configured super admins.</main>;
  }

  const data = await getAdminOverview();
  return (
    <main className="grid gap-6">
      <section className="panel p-6">
        <h1 className="text-2xl font-bold">Super Admin Panel</h1>
        <p className="mt-2 text-sm text-slate-300">All organizations, plan state, seat count, MRR, and impersonation controls.</p>
      </section>
      <section className="panel p-6">{data}</section>
    </main>
  );
}
