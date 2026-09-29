"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { setActiveOrganizationForUser } from "@/lib/services/organizations";
import { createOrganization, listOrganizationsForUser } from "@/lib/services/organizations";
import { orgCreateSchema, setActiveOrgSchema } from "@/lib/validation/schemas";

export const createOrganizationAction = async (_prevState: unknown, formData: FormData) => {
  const session = await auth();
  if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
  const payload = orgCreateSchema.parse(Object.fromEntries(formData.entries()));
  await createOrganization(session.user.id, payload);
  revalidatePath("/dashboard");
};

export const switchOrganizationAction = async (_prevState: unknown, formData: FormData) => {
  const session = await auth();
  if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
  const { organizationId } = setActiveOrgSchema.parse(Object.fromEntries(formData.entries()));
  await setActiveOrganizationForUser(session.user.id, organizationId);
  revalidatePath("/");
};

export const listMyOrganizationsAction = async () => {
  const session = await auth();
  if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
  return listOrganizationsForUser(session.user.id);
};
