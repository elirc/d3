"use client";

import { useActionState } from "react";
import { removeMemberAction, changeMemberRoleAction } from "@/actions/member-actions";

export function MemberTable({
  initialMembers
}: {
  initialMembers: Array<{ id: string; email: string; name: string | null; role: "owner" | "admin" | "member" | "viewer"; joinedAt: unknown }>;
}) {
  const [state, changeRoleAction] = useActionState(changeMemberRoleAction, null);
  const [removeState, removeRoleAction] = useActionState(removeMemberAction, null);

  return (
    <div className="panel p-4">
      <h2 className="mb-2 font-semibold">Members</h2>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-slate-400">
            <th className="py-2">Email</th>
            <th>Role</th>
            <th>Joined</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {initialMembers.map((member) => (
            <tr key={member.id} className="border-t border-white/10">
              <td className="py-2">{member.email}</td>
              <td>{member.role}</td>
              <td>{new Date(String(member.joinedAt)).toLocaleDateString()}</td>
              <td className="flex gap-2 pt-2">
                <form action={changeRoleAction} className="inline-flex gap-2">
                  <input name="userId" value={member.id} readOnly hidden />
                  <select name="role" defaultValue={member.role} className="rounded border border-white/20 bg-transparent px-2 py-1">
                    <option value="owner">owner</option>
                    <option value="admin">admin</option>
                    <option value="member">member</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <button className="rounded border border-white/20 px-2">Save</button>
                </form>
                <form action={removeRoleAction} className="inline-flex">
                  <input name="userId" value={member.id} readOnly hidden />
                  <button className="rounded border border-red-400/40 px-2 text-red-300">Remove</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
