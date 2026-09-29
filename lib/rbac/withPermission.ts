import { auth } from "@/lib/auth";
import { getActiveOrganizationForActor } from "@/lib/services/organizations";
import { canPerformAction, PermissionAction, PermissionResource } from "@/lib/rbac/permissions";

export interface PermissionContext {
  actorId: string;
  organizationId: string;
}

export const withPermission =
  (action: PermissionAction, resource: PermissionResource) =>
  <TArgs extends unknown[], TResult>(
    handler: (ctx: PermissionContext, ...args: TArgs) => Promise<TResult> | TResult
  ) =>
  async (...args: TArgs): Promise<TResult> => {
    const session = await auth();
    if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
    const organizationId = await getActiveOrganizationForActor(session.user.id);
    if (!organizationId) throw new Error("NO_ACTIVE_ORGANIZATION");

    const allowed = await canPerformAction({ organizationId, userId: session.user.id, action, resource });
    if (!allowed) throw new Error("FORBIDDEN");

    return handler({ actorId: session.user.id, organizationId }, ...args);
  };
