'use client';

import { useEffect, useRef } from 'react';
import { Alert, CopyField } from '@/ui';
import { formatDateTime } from '@/app/_lib/dates';
import type { OneTimeLink } from './state';

/** The one-time link and what to do with it. Only ever rendered from an action's response. */
export function LinkBox({ link, kind, message }: { link: OneTimeLink; kind: 'invitation' | 'reset'; message?: string }) {
  const url = `${window.location.origin}${link.path}`;
  const lasts = kind === 'invitation' ? '7 days' : '24 hours';
  const box = useRef<HTMLDivElement>(null);
  // The button pressed can be well away from the link: move focus to it so nobody has to hunt for it.
  useEffect(() => {
    box.current?.focus();
  }, []);
  const until = formatDateTime(new Date(link.expiresAt));
  const label = `${kind === 'invitation' ? 'Invitation' : 'Password reset'} link for ${link.name}`;
  return (
    <div ref={box} tabIndex={-1}>
      <Alert tone={link.emailFailed ? 'warning' : 'success'} title={message}>
        {link.emailedTo ? (
          <p>
            We have emailed it to <strong>{link.emailedTo}</strong>. It works once and lasts {lasts} (until {until}). If it has not arrived in a few
            minutes, ask them to look in their junk or spam folder, or copy the link below and send it yourself. We will not show it again.
          </p>
        ) : link.emailFailed ? (
          <p>
            The email did not go. Copy the link below and send it to {link.name} yourself. It works once and lasts {lasts} (until {until}). We will
            not show it again.
          </p>
        ) : (
          <p>
            Copy the link below and send it to {link.name} yourself. It works once and lasts {lasts} (until {until}). We do not send it, and we will
            not show it again.
          </p>
        )}
        <CopyField label={label} value={url} />
      </Alert>
    </div>
  );
}
