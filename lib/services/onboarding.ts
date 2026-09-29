import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { onboardingStates, organizations } from "@/lib/db/schema";

export const getOnboardingState = async (organizationId: string) => {
  return db.query.onboardingStates.findFirst({
    where: and(eq(onboardingStates.organizationId, organizationId))
  });
};

export const saveOnboardingStep = async (organizationId: string, step: number) => {
  const now = new Date();
  const existing = await db.query.onboardingStates.findFirst({
    where: eq(onboardingStates.organizationId, organizationId)
  });
  if (!existing) {
    await db.insert(onboardingStates).values({ organizationId, currentStep: step, createdAt: now, updatedAt: now });
    return;
  }
  await db
    .update(onboardingStates)
    .set({ currentStep: step, updatedAt: now })
    .where(eq(onboardingStates.organizationId, organizationId));
};

export const completeOnboarding = async (organizationId: string) => {
  const now = new Date();
  await db
    .update(organizations)
    .set({ onboardingCompletedAt: now, updatedAt: now })
    .where(eq(organizations.id, organizationId));
  await db
    .update(onboardingStates)
    .set({ currentStep: 3, completedAt: now, updatedAt: now })
    .where(eq(onboardingStates.organizationId, organizationId));
};
