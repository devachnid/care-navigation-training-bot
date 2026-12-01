'use client';

import { useActionState } from 'react';
import { Alert, Checkbox, ErrorSummary, Field, SubmitButton } from '@/ui';
import { summaryItems } from '@/app/_lib/form';
import forms from '@/app/_lib/forms.module.css';
import { inviteManagerAction } from './actions';
import { LinkBox } from './link-box';
import type { LinkFormState } from './state';

const ORDER = ['name', 'email'];
const initial: LinkFormState = {};

/** `canEmail`: email is set up on this service, so offer to email the link (ticked to start with). */
export function InviteForm({ practiceId, canEmail }: { practiceId: string; canEmail: boolean }) {
  const [state, action] = useActionState(inviteManagerAction, initial);
  const e = state.errors ?? {};
  return (
    <form action={action} noValidate className={forms.form}>
      <ErrorSummary errors={summaryItems(state, ORDER)} focusToken={state} />
      {state.link ? (
        <LinkBox link={state.link} kind="invitation" message={state.message} />
      ) : (
        state.success && state.message && <Alert tone="success">{state.message}</Alert>
      )}
      <input type="hidden" name="practiceId" value={practiceId} />
      <Field label="Manager's name" name="name" autoComplete="off" defaultValue={state.values?.name ?? ''} error={e.name} required />
      <Field label="Work email" name="email" type="email" autoComplete="off" defaultValue={state.values?.email ?? ''} error={e.email} required />
      <Checkbox
        name="canApprove"
        label="This manager is a clinician who will approve scenarios"
        hint="A manager cannot give themselves this later. Tick it if this person is the practice's only manager and its clinician."
        defaultChecked={state.values?.canApprove === 'on'}
      />
      {canEmail && (
        <Checkbox
          name="sendEmail"
          label="Email the invitation link to them"
          hint="You will still see the link, in case you need to pass it on another way."
          // Ticked for each new invitation; after a refused one, as it was left.
          defaultChecked={state.values ? state.values.sendEmail === 'on' : true}
        />
      )}
      <div className={forms.actions}>
        <SubmitButton pendingLabel={canEmail ? 'Making the invitation…' : 'Making the link…'}>
          {canEmail ? 'Make the invitation' : 'Make an invitation link'}
        </SubmitButton>
      </div>
    </form>
  );
}
