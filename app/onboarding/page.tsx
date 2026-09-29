import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { createInvitationAction } from "@/actions/invite-actions";
import { saveOnboardingAction as persistOnboardingAction } from "@/actions/onboarding-actions";

export default async function OnboardingPage() {
  const session = await auth();
  const orgId = session?.user?.id ? await getActiveOrganizationForActor(session.user.id) : null;
  if (!session?.user || !orgId) {
    return <main className="panel p-6">Onboarding requires an active organization.</main>;
  }
  return (
    <main>
      <OnboardingWizard organizationId={orgId} createInvitationAction={createInvitationAction} saveOnboardingAction={persistOnboardingAction} />
    </main>
  );
}
