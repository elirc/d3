import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { organizationMemberships, organizations, users, onboardingStates } from "@/lib/db/schema";

export interface OrganizationPayload {
  name: string;
  slug: string;
}

export const setActiveOrganizationForUser = async (userId: string, organizationId: string) => {
  const membership = await db.query.organizationMemberships.findFirst({
    with: { organization: true },
    where: and(eq(organizationMemberships.userId, userId), eq(organizationMemberships.organizationId, organizationId), isNull(organizationMemberships.deletedAt))
  });
  if (!membership?.organization || membership.organization.deletedAt) {
    throw new Error("NOT_MEMBER_OF_ORGANIZATION");
  }

  return db.update(users).set({ activeOrganizationId: organizationId }).where(eq(users.id, userId));
};

export const getActiveOrganizationForActor = async (userId: string): Promise<string | null> => {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { activeOrganizationId: true }
  });

  if (user?.activeOrganizationId) {
    const activeMatch = await db.query.organizationMemberships.findFirst({
      where: and(
        eq(organizationMemberships.userId, userId),
        eq(organizationMemberships.organizationId, user.activeOrganizationId),
        isNull(organizationMemberships.deletedAt)
      )
    });
    if (activeMatch) return user.activeOrganizationId;
  }

  const memberships = await db
    .select({ organizationId: organizationMemberships.organizationId })
    .from(organizationMemberships)
    .where(and(eq(organizationMemberships.userId, userId), isNull(organizationMemberships.deletedAt)))
    .orderBy(desc(organizationMemberships.joinedAt))
    .limit(1);

  if (memberships[0]) {
    return memberships[0].organizationId;
  }

  return null;
};

export const createOrganization = async (ownerId: string, input: OrganizationPayload) => {
  const now = new Date();
  const [org] = await db
    .insert(organizations)
    .values({
      ...input,
      createdAt: now,
      updatedAt: now
    })
    .returning({ id: organizations.id });

  if (!org) {
    throw new Error("Unable to create organization");
  }

  await db.insert(organizationMemberships).values({
    organizationId: org.id,
    userId: ownerId,
    role: "owner",
    joinedAt: now
  });

  await db.insert(onboardingStates).values({ organizationId: org.id, currentStep: 1, createdAt: now, updatedAt: now });
  await db.update(users).set({ activeOrganizationId: org.id }).where(eq(users.id, ownerId));

  return org.id;
};

export const listOrganizationsForUser = async (userId: string) => {
  return db
    .select({
      organization: organizations,
      role: organizationMemberships.role
    })
    .from(organizationMemberships)
    .innerJoin(organizations, and(eq(organizationMemberships.organizationId, organizations.id), isNull(organizations.deletedAt)))
    .where(and(eq(organizationMemberships.userId, userId), isNull(organizationMemberships.deletedAt)))
    .orderBy(asc(organizations.name));
};

export const getOrganizationWithMembers = async (organizationId: string) => {
  const org = await db.query.organizations.findFirst({
    where: and(eq(organizations.id, organizationId), isNull(organizations.deletedAt))
  });
  return org ?? null;
};

export const setOrganizationPlan = async (organizationId: string, plan: "free" | "pro" | "enterprise") => {
  return db.update(organizations).set({ plan }).where(eq(organizations.id, organizationId));
};
