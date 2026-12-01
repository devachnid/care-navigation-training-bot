import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import { formatDateTime } from '@/app/_lib/dates';
import { invitationEmail, type InvitationEmailInput } from './invitation';
import { emailSettingsFrom, emailSettingsProblem, type EmailEnv, type EmailSettings } from './settings';

let warned = false;

/**
 * The settings from this server's environment, or null when email is not set up. When the relay
 * login is set but something else is missing or unreadable, says why in the server log, once.
 */
export function emailSettings(): EmailSettings | null {
  const env = process.env as EmailEnv;
  const settings = emailSettingsFrom(env);
  if (!settings && !warned) {
    const problem = emailSettingsProblem(env);
    if (problem) {
      warned = true;
      console.warn(`Invitation email is switched off: ${problem}`);
    }
  }
  return settings;
}

/** True when invitations can be emailed. Pages use it to offer the choice and to word their help. */
export function emailEnabled(): boolean {
  return emailSettings() !== null;
}

type Mailer = Pick<Transporter, 'sendMail'>;
let cached: { key: string; mailer: Mailer } | null = null;

function mailerFor(s: EmailSettings): Mailer {
  const key = `${s.host}:${s.port}:${s.user}`;
  if (cached?.key !== key) {
    cached = {
      key,
      mailer: nodemailer.createTransport({
        host: s.host,
        port: s.port,
        secure: s.secure,
        // On 587 the relay must upgrade to TLS: never send the password or the link in the clear.
        requireTLS: !s.secure,
        auth: { user: s.user, pass: s.password },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      }),
    };
  }
  return cached.mailer;
}

export type InvitationToSend = Omit<InvitationEmailInput, 'url' | 'expires'> & {
  to: string;
  /** The one-time token. It goes into the email and nowhere else; it is never logged. */
  token: string;
  expiresAt: Date;
};

/**
 * Emails an invitation link through the SMTP relay. Never throws: a failure is logged without the
 * link and reported as `{ ok: false }`, so the page can still show the link to pass on by hand.
 */
export async function sendInvitationEmail(invite: InvitationToSend): Promise<{ ok: boolean }> {
  const settings = emailSettings();
  if (!settings) return { ok: false };
  const message = invitationEmail({
    name: invite.name,
    practiceName: invite.practiceName,
    inviterName: invite.inviterName,
    role: invite.role,
    url: `${settings.appUrl}/invite/${invite.token}`,
    expires: formatDateTime(invite.expiresAt),
  });
  try {
    await mailerFor(settings).sendMail({ from: settings.from, to: invite.to, ...message });
    return { ok: true };
  } catch (err) {
    // The error can quote the message; log only what helps fix the relay.
    const e = err as { code?: unknown; responseCode?: unknown; command?: unknown };
    console.error('Invitation email failed', { code: e.code, responseCode: e.responseCode, command: e.command });
    return { ok: false };
  }
}
