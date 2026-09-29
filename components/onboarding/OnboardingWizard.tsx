"use client";

import { useActionState, useState } from "react";

export function OnboardingWizard({
  organizationId,
  createInvitationAction,
  saveOnboardingAction
}: {
  organizationId: string;
  createInvitationAction: (state: unknown, formData: FormData) => Promise<unknown>;
  saveOnboardingAction: (state: unknown, formData: FormData) => Promise<unknown>;
}) {
  const [step, setStep] = useState(1);
  const [, inviteFormAction] = useActionState(createInvitationAction, null);
  const [, saveFormAction] = useActionState(saveOnboardingAction, null);

  return (
    <main className="panel p-6">
      <h1 className="text-2xl font-bold">Welcome to onboarding</h1>
      <div className="mt-6">
        <div>Step {step} / 3</div>
        {step === 1 ? <p>Name and configure your org</p> : step === 2 ? <p>Invite teammates</p> : <p>Choose plan</p>}
      </div>
      {step === 2 ? (
        <form action={inviteFormAction} className="mt-4 flex flex-col gap-2">
          <input type="hidden" name="organizationId" value={organizationId} />
          <input name="email" placeholder="teammate@example.com" className="rounded border px-3 py-2 bg-transparent" />
          <button className="rounded bg-accent-500 px-4 py-2 w-fit">Invite</button>
        </form>
      ) : null}
      <div className="mt-6 flex gap-2">
        <button
          className="rounded border border-white/20 px-3 py-2"
          onClick={() => setStep(Math.max(1, step - 1))}
          type="button">
          Back
        </button>
        {step < 3 ? (
          <button className="rounded bg-accent-500 px-3 py-2" onClick={() => setStep(step + 1)} type="button">
            Continue
          </button>
        ) : (
          <form action={saveFormAction}>
            <input type="hidden" name="organizationId" value={organizationId} />
            <button className="rounded bg-accent-500 px-3 py-2">Finish</button>
          </form>
        )}
      </div>
    </main>
  );
}
