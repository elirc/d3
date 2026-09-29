import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { listOrganizationsForUser } from "@/lib/services/organizations";
import { canPerformAction } from "@/lib/rbac/permissions";
import { getPlanLimits } from "@/lib/billing/limits";
import { OrgSwitcher } from "@/components/layout/OrgSwitcher";
import { UsageBar } from "@/components/billing/UsageBar";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return <main>Please sign in.</main>;
  const orgId = await getActiveOrganizationForActor(session.user.id);
  const canInvite = orgId
    ? await canPerformAction({ organizationId: orgId, userId: session.user.id, action: "invite", resource: "invitation" })
    : false;
  const plan = orgId ? await getPlanLimits(orgId) : null;
  const usage = 0;
  const availableOrgs = await listOrganizationsForUser(session.user.id);

  return (
    <main className="grid gap-6">
      <section className="panel p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <OrgSwitcher
            activeOrganizationId={orgId}
            organizations={availableOrgs.map(({ organization, role }) => ({
              organizationId: organization.id,
              name: `${organization.name} (${role})`
            }))}
          />
        </div>
        <p className="mt-2 text-sm text-slate-300">
          Your active org features are driven by role and plan gates. Actions here should be wrapped with permission HOFs.
        </p>
      </section>
      <section className="panel p-6">
        <h2 className="mb-3 text-lg font-semibold">Plan gating</h2>
        <p className="text-sm text-slate-300">Current plan limits: {plan ? `${plan.apiCalls} API calls/month` : "loading..."}</p>
        <UsageBar consumed={usage} max={plan ? plan.apiCalls : 1} />
      </section>
      <section className="panel p-6">
        <h2 className="mb-3 text-lg font-semibold">Member actions</h2>
        <p className="text-sm text-slate-300">
          Invite permission: <span className="font-semibold">{canInvite ? "allowed" : "not allowed"}</span>
        </p>
      </section>
    </main>
  );
}
