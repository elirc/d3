"use server";

import { getOnboardingState } from "@/lib/services/onboarding";
import { withPermission } from "@/lib/rbac/withPermission";
import { completeOnboarding, saveOnboardingStep } from "@/lib/services/onboarding";
import { onboardingStepSchema } from "@/lib/validation/schemas";

export const saveOnboardingAction = withPermission("edit", "onboarding")(
  async (ctx, formData: FormData) => {
    const payload = onboardingStepSchema.parse({
      organizationId: ctx.organizationId,
      step: Number(formData.get("step"))
    });
    await saveOnboardingStep(ctx.organizationId, payload.step);
    if (payload.step >= 3) {
      await completeOnboarding(ctx.organizationId);
    }
  }
);

export const getOnboardingAction = async (organizationId: string) => getOnboardingState(organizationId);
