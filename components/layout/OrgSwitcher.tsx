"use client";

import { useActionState } from "react";
import { switchOrganizationAction } from "@/actions/org-actions";

export function OrgSwitcher({
  organizations,
  activeOrganizationId
}: {
  organizations: Array<{ organizationId: string; name: string }>;
  activeOrganizationId: string | null;
}) {
  const [, action, pending] = useActionState(switchOrganizationAction, null);

  return (
    <form action={action} className="flex items-center gap-2">
      <select
        name="organizationId"
        defaultValue={activeOrganizationId ?? ""}
        className="rounded border border-white/20 bg-black/20 px-3 py-2 text-sm">
        <option value="" disabled>
          Switch organization
        </option>
        {organizations.map((org) => (
          <option key={org.organizationId} value={org.organizationId}>
            {org.name}
          </option>
        ))}
      </select>
      <button className="rounded bg-accent-500 px-3 py-2 text-sm" disabled={pending}>
        Switch
      </button>
    </form>
  );
}
