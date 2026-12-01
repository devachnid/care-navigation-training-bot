'use client';

import { useEffect, useRef } from 'react';
import { Alert, CopyField } from '@/ui';
import { formatDateTime } from '@/app/_lib/dates';
import type { LinkState } from './state';
import styles from './team.module.css';

/**
 * Shows a link the app will never show again. The address is built here in the browser from the
 * token held in the action's state; nothing is stored and the token is never put in a page address.
 */
export function OneTimeLink({ link, kind }: { link: NonNullable<LinkState['link']>; kind: 'invite' | 'reset' }) {
  const url = `${typeof window === 'undefined' ? '' : window.location.origin}/invite/${link.token}`;
  const expires = formatDateTime(new Date(link.expiresAt));
  const isInvite = kind === 'invite';
  const box = useRef<HTMLDivElement>(null);
  // The button pressed can be well away from the link: move focus to it so nobody has to hunt for it.
  useEffect(() => {
    box.current?.focus();
  }, []);
  const lasts = isInvite ? '7 days' : '24 hours';
  const lose = isInvite ? ' If you lose it, cancel the invitation and make a new one.' : ' If you lose it, make a new one.';

  if (isInvite && link.emailedTo) {
    return (
      <div ref={box} tabIndex={-1}>
        <Alert tone="success" title={`Invitation emailed to ${link.name}`}>
          <div className={styles.link}>
            <ul className={styles.instructions}>
              <li>
                We have emailed the invitation link to <strong>{link.emailedTo}</strong>.
              </li>
              <li>
                It works once and lasts {lasts}, until {expires}.
              </li>
              <li>
                If it has not arrived in a few minutes, ask them to look in their junk or spam folder. Or copy the link below and pass it on
                yourself.
              </li>
              <li>
                <strong>The link will not be shown again.</strong>
                {lose}
              </li>
            </ul>
            <CopyField label="Invitation link" value={url} />
          </div>
        </Alert>
      </div>
    );
  }

  return (
    <div ref={box} tabIndex={-1}>
      <Alert
        tone={link.emailFailed ? 'warning' : 'success'}
        title={
          link.emailFailed
            ? `The email to ${link.name} could not be sent`
            : isInvite
              ? `Invitation link for ${link.name}`
              : `Password reset link${link.name ? ` for ${link.name}` : ''}`
        }
      >
        <div className={styles.link}>
          {link.emailFailed && <p className={styles.failed}>The invitation was made, but the email did not go. Copy the link and pass it on yourself.</p>}
          <CopyField label={isInvite ? 'Invitation link' : 'Password reset link'} value={url} />
          <ul className={styles.instructions}>
            <li>This link works once. After it has been used it stops working.</li>
            <li>
              It lasts {lasts}, until {expires}.
            </li>
            <li>Pass it to {link.name || 'them'} yourself, for example in a message or in person.</li>
            <li>
              <strong>It will not be shown again.</strong> Copy it now.
              {lose}
            </li>
          </ul>
        </div>
      </Alert>
    </div>
  );
}
