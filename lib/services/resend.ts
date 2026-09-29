import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const from = process.env.RESEND_FROM ?? "SaaS <no-reply@resend.dev>";

export const sendInviteEmail = async (email: string, token: string, organizationName: string, role: string) => {
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/invitations/${encodeURIComponent(token)}`;
  await resend.emails.send({
    from,
    to: email,
    subject: `You're invited to ${organizationName}`,
    html: `<p>You were invited as <strong>${role}</strong> to ${organizationName}.</p><p><a href="${inviteUrl}">Join organization</a></p>`
  });
};
