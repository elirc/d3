import { z } from "zod";

export const orgCreateSchema = z.object({
  name: z.string().min(2, "Organization name is required"),
  slug: z
    .string()
    .min(2)
    .max(32)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Only lowercase letters, numbers and hyphen")
});

export const setActiveOrgSchema = z.object({ organizationId: z.string().uuid() });

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["owner", "admin", "member", "viewer"])
});

export const acceptInviteSchema = z.object({ token: z.string().min(20) });

export const updateMemberRoleSchema = z.object({
  organizationId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(["owner", "admin", "member", "viewer"])
});

export const membershipRemoveSchema = z.object({ organizationId: z.string().uuid(), userId: z.string().uuid() });

export const apiKeyCreateSchema = z.object({
  name: z.string().min(2).max(72),
  scopes: z.array(z.enum(["read", "write", "admin"])).min(1)
});

export const billingSchema = z.object({
  plan: z.enum(["free", "pro", "enterprise"]),
  organizationId: z.string().uuid().optional()
});

export const onboardingStepSchema = z.object({
  step: z.coerce.number().int().min(1).max(3),
  organizationId: z.string().uuid()
});
