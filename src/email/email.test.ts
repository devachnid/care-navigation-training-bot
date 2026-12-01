import { describe, expect, it } from 'vitest';
import { invitationEmail, escapeHtml } from './invitation';
import { MAILJET_SMTP_HOST, appUrlFrom, emailSettingsFrom, emailSettingsProblem, senderFrom } from './settings';

const mailjet = { SMTP_USER: 'api-key', SMTP_PASSWORD: 'secret-key', EMAIL_FROM: 'Practice <practice@example.org>', APP_URL: 'https://calls.example.org/' };

describe('email settings', () => {
  it('is off unless the relay login, the sender and the site address are all set', () => {
    expect(emailSettingsFrom({})).toBeNull();
    expect(emailSettingsFrom({ ...mailjet, SMTP_USER: '' })).toBeNull();
    expect(emailSettingsFrom({ ...mailjet, SMTP_PASSWORD: undefined })).toBeNull();
    expect(emailSettingsFrom({ ...mailjet, EMAIL_FROM: '  ' })).toBeNull();
    expect(emailSettingsFrom({ ...mailjet, APP_URL: undefined })).toBeNull();
  });

  it('defaults to the Mailjet relay on port 587 with STARTTLS', () => {
    expect(emailSettingsFrom(mailjet)).toEqual({
      host: MAILJET_SMTP_HOST,
      port: 587,
      secure: false,
      user: 'api-key',
      password: 'secret-key',
      from: 'Practice <practice@example.org>',
      appUrl: 'https://calls.example.org',
    });
  });

  it('takes another host and port, using TLS from the start on 465, and refuses a nonsense port', () => {
    const s = emailSettingsFrom({ ...mailjet, SMTP_HOST: 'smtp.example.net', SMTP_PORT: '465' });
    expect(s).toMatchObject({ host: 'smtp.example.net', port: 465, secure: true });
    expect(emailSettingsFrom({ ...mailjet, SMTP_PORT: 'abc' })).toBeNull();
    expect(emailSettingsFrom({ ...mailjet, SMTP_PORT: '70000' })).toBeNull();
  });

  it('takes the site address from APP_URL, keeping only the origin', () => {
    expect(appUrlFrom({ APP_URL: 'https://calls.example.org/some/path?x=1' })).toBe('https://calls.example.org');
    expect(appUrlFrom({ APP_URL: 'http://localhost:3000' })).toBe('http://localhost:3000');
    expect(appUrlFrom({ APP_URL: 'not a url' })).toBeNull();
    expect(appUrlFrom({ APP_URL: 'javascript:alert(1)' })).toBeNull();
  });

  it('on Vercel without APP_URL, uses the production domain or the preview branch address', () => {
    expect(appUrlFrom({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'calls.example.org', VERCEL_URL: 'x-123.vercel.app' })).toBe(
      'https://calls.example.org',
    );
    expect(appUrlFrom({ VERCEL_ENV: 'preview', VERCEL_BRANCH_URL: 'app-git-branch.vercel.app', VERCEL_URL: 'x-123.vercel.app' })).toBe(
      'https://app-git-branch.vercel.app',
    );
    expect(appUrlFrom({ VERCEL_ENV: 'development', VERCEL_URL: 'x.vercel.app' })).toBeNull();
    expect(appUrlFrom({})).toBeNull();
  });
});

describe('invitation email', () => {
  const input = {
    name: 'Rhian Evans',
    practiceName: 'Bryn Surgery',
    inviterName: 'Delyth Morgan',
    role: 'trainee' as const,
    url: 'https://calls.example.org/invite/abc123',
    expires: '8 Dec 2026, 14:05',
  };

  it('says who invited them, where to, the link, and when it stops working', () => {
    const m = invitationEmail(input);
    expect(m.subject).toBe('Join Bryn Surgery on Care navigation call practice');
    expect(m.text).toContain('Hello Rhian Evans,');
    expect(m.text).toContain('Delyth Morgan has invited you to join Bryn Surgery');
    expect(m.text).toContain('as a member of staff');
    expect(m.text).toContain('\nhttps://calls.example.org/invite/abc123\n');
    expect(m.text).toContain('until 8 Dec 2026, 14:05');
    expect(m.html).toContain('href="https://calls.example.org/invite/abc123"');
    expect(invitationEmail({ ...input, role: 'manager' }).text).toContain('as a manager');
  });

  it('escapes names in the HTML and keeps every typed value on one line', () => {
    const m = invitationEmail({ ...input, name: '<b>Eve</b>', practiceName: 'A & B\r\nBcc: x@example.com', inviterName: 'O\'Neil "Boss"' });
    expect(m.html).toContain('&lt;b&gt;Eve&lt;/b&gt;');
    expect(m.html).not.toContain('<b>Eve</b>');
    expect(m.html).toContain('A &amp; B Bcc: x@example.com');
    expect(m.html).toContain('O&#39;Neil &quot;Boss&quot;');
    expect(m.subject).toBe('Join A & B Bcc: x@example.com on Care navigation call practice');
    expect(m.subject).not.toMatch(/[\r\n]/);
  });

  it('escapeHtml covers the five characters that matter', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
});

describe('the sender (EMAIL_FROM) as nodemailer reads it', () => {
  const envelopeFrom = async (from: string) => {
    const nodemailer = (await import('nodemailer')).default;
    const info = await nodemailer
      .createTransport({ streamTransport: true, buffer: true })
      .sendMail({ from, to: 'someone@example.org', subject: 's', text: 't' });
    return info.envelope.from;
  };

  it('a value wrapped in quotes, as pasted into Vercel, still sends from the real address', async () => {
    const s = emailSettingsFrom({ ...mailjet, EMAIL_FROM: '"No Reply - Ashgrove Medical Group <no-reply@ashgrovemedicalgroup.app>"' });
    expect(s?.from).toBe('No Reply - Ashgrove Medical Group <no-reply@ashgrovemedicalgroup.app>');
    expect(await envelopeFrom(s!.from)).toBe('no-reply@ashgrovemedicalgroup.app');
  });
});

describe('senderFrom', () => {
  it('keeps a name and address, or a bare address, as written', () => {
    expect(senderFrom('Practice <practice@example.org>')).toBe('Practice <practice@example.org>');
    expect(senderFrom('"Smith, Jo" <jo@example.org>')).toBe('"Smith, Jo" <jo@example.org>');
    expect(senderFrom('  practice@example.org ')).toBe('practice@example.org');
  });

  it('removes one pair of quotes around the whole value', () => {
    expect(senderFrom('"Practice <practice@example.org>"')).toBe('Practice <practice@example.org>');
    expect(senderFrom("'practice@example.org'")).toBe('practice@example.org');
  });

  it('refuses anything that is not a sender, so email stays off instead of sending from a made-up address', () => {
    for (const bad of ['', 'Practice', 'Practice <>', 'Practice <not an address>', '<a@b.c> <d@e.f>', 'practice@example', '"Practice" practice@example.org']) {
      expect(senderFrom(bad), bad).toBeNull();
    }
    expect(emailSettingsFrom({ ...mailjet, EMAIL_FROM: 'No Reply' })).toBeNull();
  });
});

describe('emailSettingsProblem', () => {
  it('says nothing when email is not set up at all, or is set up correctly', () => {
    expect(emailSettingsProblem({})).toBeNull();
    expect(emailSettingsProblem(mailjet)).toBeNull();
    expect(emailSettingsProblem({ ...mailjet, EMAIL_FROM: '"Practice <practice@example.org>"' })).toBeNull();
  });

  it('names what is wrong once the relay login is set', () => {
    expect(emailSettingsProblem({ ...mailjet, SMTP_PASSWORD: '' })).toMatch(/SMTP_PASSWORD/);
    expect(emailSettingsProblem({ ...mailjet, EMAIL_FROM: undefined })).toMatch(/EMAIL_FROM is not set/);
    expect(emailSettingsProblem({ ...mailjet, EMAIL_FROM: 'No Reply' })).toMatch(/EMAIL_FROM is not a sender/);
    expect(emailSettingsProblem({ ...mailjet, APP_URL: undefined })).toMatch(/APP_URL/);
    expect(emailSettingsProblem({ ...mailjet, SMTP_PORT: 'abc' })).toMatch(/SMTP_PORT/);
  });
});
