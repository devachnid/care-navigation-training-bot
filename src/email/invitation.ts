/**
 * The invitation email: plain text, with a simple HTML copy. Pure, so it can be tested. Every value
 * that came from a person (names, practice name) is escaped in the HTML.
 */

export const PRODUCT_NAME = 'Care navigation call practice';

export type InvitationEmailInput = {
  /** The invitee's name, as the manager typed it. */
  name: string;
  practiceName: string;
  /** Who made the invitation. */
  inviterName: string;
  role: 'trainee' | 'manager';
  /** The full one-time link, `https://…/invite/<token>`. */
  url: string;
  /** When the link stops working, already written for people ("12 Nov 2026, 14:05"). */
  expires: string;
};

export type EmailMessage = { subject: string; text: string; html: string };

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Line breaks and runs of spaces become one space, so nothing typed can start a new line or header. */
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

export function invitationEmail(input: InvitationEmailInput): EmailMessage {
  const name = oneLine(input.name);
  const practice = oneLine(input.practiceName);
  const inviter = oneLine(input.inviterName);
  const as = input.role === 'manager' ? 'a manager' : 'a member of staff';

  const subject = `Join ${practice} on ${PRODUCT_NAME}`;

  const text = [
    `Hello ${name},`,
    '',
    `${inviter} has invited you to join ${practice} on ${PRODUCT_NAME} as ${as}. It is a training tool where GP reception staff practise care navigation calls with a simulated caller.`,
    '',
    'To accept, open this link:',
    input.url,
    '',
    `The link works once and lasts 7 days, until ${input.expires}. Do not forward this email: anyone with the link can use it.`,
    '',
    'If you were not expecting this invitation, you can ignore this email.',
  ].join('\n');

  const e = escapeHtml;
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f2f5f7;color:#14212b;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:2px solid #c9d3da;border-radius:8px">
<p style="margin:0 0 16px">Hello ${e(name)},</p>
<p style="margin:0 0 16px">${e(inviter)} has invited you to join <strong>${e(practice)}</strong> on ${e(PRODUCT_NAME)} as ${e(as)}. It is a training tool where GP reception staff practise care navigation calls with a simulated caller.</p>
<p style="margin:0 0 24px"><a href="${e(input.url)}" style="display:inline-block;padding:12px 20px;background:#005eb8;color:#ffffff;font-weight:bold;text-decoration:none;border-radius:6px">Accept the invitation</a></p>
<p style="margin:0 0 16px">Or copy this link into your browser:<br><a href="${e(input.url)}" style="color:#005eb8;word-break:break-all">${e(input.url)}</a></p>
<p style="margin:0 0 16px">The link works once and lasts 7 days, until ${e(input.expires)}. Do not forward this email: anyone with the link can use it.</p>
<p style="margin:0;color:#4a5a66">If you were not expecting this invitation, you can ignore this email.</p>
</div>
</body>
</html>`;

  return { subject, text, html };
}
