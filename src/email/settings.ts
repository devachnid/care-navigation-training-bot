/**
 * Email settings, read from the environment. Email is optional: with no settings the service works
 * as before and managers pass invitation links on themselves. Pure (the environment is passed in),
 * so it can be tested.
 *
 * Built for the Mailjet SMTP relay (in-v3.mailjet.com, port 587 with STARTTLS; the username is the
 * Mailjet API key and the password its secret key), but any SMTP relay works.
 */

export const MAILJET_SMTP_HOST = 'in-v3.mailjet.com';
export const DEFAULT_SMTP_PORT = 587;

export type EmailSettings = {
  host: string;
  port: number;
  /** Port 465 speaks TLS from the start; any other port upgrades with STARTTLS, which is then required. */
  secure: boolean;
  user: string;
  password: string;
  /** The sender, for example `Care Navigation Practice <practice@example.org>`. Must be a sender Mailjet has verified. */
  from: string;
  /** The site's address, with no trailing slash, for links in emails, for example `https://practice.example.org`. */
  appUrl: string;
};

export type EmailEnv = Partial<
  Record<
    | 'SMTP_HOST'
    | 'SMTP_PORT'
    | 'SMTP_USER'
    | 'SMTP_PASSWORD'
    | 'EMAIL_FROM'
    | 'APP_URL'
    | 'VERCEL_ENV'
    | 'VERCEL_PROJECT_PRODUCTION_URL'
    | 'VERCEL_BRANCH_URL'
    | 'VERCEL_URL',
    string
  >
>;

/**
 * The site's own address for links in emails. Never taken from the request (a forged Host header
 * would otherwise put someone else's site in the link). `APP_URL` if set; otherwise, on Vercel, the
 * production domain for production and the branch address for a preview.
 */
export function appUrlFrom(env: EmailEnv): string | null {
  const explicit = env.APP_URL?.trim();
  if (explicit) {
    try {
      const url = new URL(explicit);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      return url.origin;
    } catch {
      return null;
    }
  }
  const host =
    env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_ENV === 'preview' ? (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL) : undefined;
  return host ? `https://${host}` : null;
}

const ADDRESS = /^[^\s<>@"]+@[^\s<>@"]+\.[^\s<>@"]+$/;

/**
 * The sender as the mail library needs it, `Name <address>` or a bare address, or null if it is not
 * one. One pair of quotes around the whole value is removed: Vercel keeps quotes typed into a value
 * (a `.env` file drops them), and `"Name <address>"` would otherwise be read as a name with no
 * address, so the message would go out from a made-up address and never be delivered.
 */
export function senderFrom(raw: string | undefined): string | null {
  let value = raw?.trim() ?? '';
  const wrapped = value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")));
  if (wrapped) value = value.slice(1, -1).trim();
  const named = /^(.*?)\s*<([^<>]*)>$/.exec(value);
  if (named) return ADDRESS.test(named[2].trim()) && !named[1].includes('<') ? value : null;
  return ADDRESS.test(value) ? value : null;
}

/**
 * Why email is off although the relay login is set, for the server log; null when nothing is wrong
 * or when email has not been set up at all.
 */
export function emailSettingsProblem(env: EmailEnv): string | null {
  if (!env.SMTP_USER?.trim()) return null;
  if (!env.SMTP_PASSWORD?.trim()) return 'SMTP_PASSWORD is not set.';
  if (!env.EMAIL_FROM?.trim()) return 'EMAIL_FROM is not set.';
  if (!senderFrom(env.EMAIL_FROM)) return 'EMAIL_FROM is not a sender like Name <name@example.org> or name@example.org.';
  if (!appUrlFrom(env)) return 'APP_URL is not set or is not a web address, and this is not a Vercel production or preview deployment.';
  if (!emailSettingsFrom(env)) return 'SMTP_PORT is not a port number.';
  return null;
}

/** The settings, or null when email is not set up (any of the required values is missing or invalid). */
export function emailSettingsFrom(env: EmailEnv): EmailSettings | null {
  const user = env.SMTP_USER?.trim();
  const password = env.SMTP_PASSWORD?.trim();
  const from = senderFrom(env.EMAIL_FROM);
  const appUrl = appUrlFrom(env);
  if (!user || !password || !from || !appUrl) return null;
  const rawPort = env.SMTP_PORT?.trim();
  const port = rawPort ? Number(rawPort) : DEFAULT_SMTP_PORT;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return {
    host: env.SMTP_HOST?.trim() || MAILJET_SMTP_HOST,
    port,
    secure: port === 465,
    user,
    password,
    from,
    appUrl,
  };
}
