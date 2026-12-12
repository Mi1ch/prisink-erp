import type { EmailMessage } from "./index";

const appName = () => process.env.APP_NAME ?? "Prisink ERP";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

function layout(title: string, body: string, action: { label: string; url: string }): string {
  return `<!doctype html><html><body style="margin:0;background:#f5f6f4;font-family:Arial,Helvetica,sans-serif;color:#1f2933">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="100%" style="max-width:520px;background:#ffffff;border-radius:12px;padding:28px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:18px;font-weight:bold;color:#2f8f2f;padding-bottom:16px">${escapeHtml(appName())}</td></tr>
<tr><td style="font-size:20px;font-weight:bold;padding-bottom:12px">${escapeHtml(title)}</td></tr>
<tr><td style="font-size:15px;line-height:1.5;padding-bottom:20px">${body}</td></tr>
<tr><td><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#3a9a2c;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${escapeHtml(action.label)}</a></td></tr>
<tr><td style="font-size:12px;color:#6b7280;padding-top:20px">If the button doesn't work, copy this link into your browser:<br>${escapeHtml(action.url)}</td></tr>
</table></td></tr></table></body></html>`;
}

export function verifyEmailMessage(to: string, name: string, url: string): EmailMessage {
  const title = "Confirm your email address";
  return {
    to,
    subject: `${title} — ${appName()}`,
    text: `Hi ${name},\n\nConfirm your email address to finish setting up your account:\n${url}\n`,
    html: layout(title, `Hi ${escapeHtml(name)},<br><br>Confirm your email address to finish setting up your account.`, {
      label: "Confirm email",
      url,
    }),
  };
}

export function resetPasswordMessage(to: string, name: string, url: string): EmailMessage {
  const title = "Reset your password";
  return {
    to,
    subject: `${title} — ${appName()}`,
    text: `Hi ${name},\n\nUse this link to choose a new password (valid for 1 hour):\n${url}\n\nIf you didn't ask for this, ignore this email.`,
    html: layout(
      title,
      `Hi ${escapeHtml(name)},<br><br>Use the button below to choose a new password. The link is valid for 1 hour.<br><br>If you didn't ask for this, you can ignore this email.`,
      { label: "Choose a new password", url },
    ),
  };
}

export function invitationMessage(to: string, businessName: string, inviterName: string, role: string, url: string): EmailMessage {
  const title = `Join ${businessName}`;
  return {
    to,
    subject: `${inviterName} invited you to ${businessName} — ${appName()}`,
    text: `${inviterName} invited you to join ${businessName} as ${role}.\n\nAccept the invitation:\n${url}\n\nThe link expires in 7 days.`,
    html: layout(
      title,
      `${escapeHtml(inviterName)} invited you to join <b>${escapeHtml(businessName)}</b> as <b>${escapeHtml(role)}</b>.<br><br>The invitation expires in 7 days.`,
      { label: "Accept invitation", url },
    ),
  };
}
