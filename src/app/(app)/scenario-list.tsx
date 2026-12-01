'use client';

import { useActionState, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, EmptyState, Field, SubmitButton, Tag, VisuallyHidden } from '@/ui';
import { initialFormState } from '@/app/_lib/form';
import { DIFFICULTY_LABEL, LATEST_RESULT } from '@/app/_lib/labels';
import stack from '@/app/_lib/stack.module.css';
import { startCallAction } from './actions';
import {
  NO_FILTERS,
  callFiltersQuery,
  countCallFilters,
  isFiltered,
  matchesCallFilters,
  type CallFilters,
} from './call-filters';
import styles from './home.module.css';

export type ScenarioCardData = {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  approved: boolean;
  /** The person's own progress; null if they have not had a call assessed on this scenario. */
  progress: { attempts: number; bestScore: number; latest: 'passed' | 'not_yet' | 'unsafe' } | null;
};


type ListProps = {
  scenarios: ScenarioCardData[];
  draftNote: string;
  /** The filters in the page address when it was loaded. */
  initialFilters: CallFilters;
};

export function ScenarioList({ scenarios, draftNote, initialFilters }: ListProps) {
  const [state, action] = useActionState(startCallAction, initialFormState);
  const [filters, setFilters] = useState(initialFilters);
  const shown = scenarios.filter(s => matchesCallFilters(s, filters));

  function changeFilters(next: CallFilters) {
    setFilters(next);
    // Kept in the address so a reload or the Back button comes back to the same list.
    window.history.replaceState(null, '', `${window.location.pathname}${callFiltersQuery(next)}`);
  }

  // The button pressed disappears once nothing is filtered, so put focus on the first filter instead.
  function clearFilters() {
    changeFilters(NO_FILTERS);
    document.getElementById(FIRST_FILTER)?.focus();
  }

  const notice = useRef<HTMLDivElement>(null);
  // The button pressed may be far below the message: move focus to it when a call is refused.
  useEffect(() => {
    if (state.message) notice.current?.focus();
  }, [state]);
  return (
    <>
      {state.message && (
        <div ref={notice} tabIndex={-1} className={stack.alerts}>
          <Alert
            tone={state.errors?.limit ? 'warning' : 'error'}
            title={state.errors?.limit ? 'No more calls today' : 'The call could not start'}
          >
            {state.message}
          </Alert>
        </div>
      )}
      {scenarios.length > 1 && (
        <Filters scenarios={scenarios} filters={filters} shown={shown.length} onChange={changeFilters} onClear={clearFilters} />
      )}
      {shown.length === 0 ? (
        <EmptyState
          title="No calls match these filters"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Show all calls
            </Button>
          }
        >
          Change the filters above to see more calls.
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {shown.map(s => (
            <li key={s.id}>
              <Card
                title={s.title}
                headingLevel={2}
                actions={
                  <>
                    <Tag tone={s.difficulty}>{DIFFICULTY_LABEL[s.difficulty]}</Tag>
                    {!s.approved && <Tag tone="draft">Draft</Tag>}
                  </>
                }
              >
                {!s.approved && <p className={styles.draftNote}>{draftNote}</p>}
                {s.progress ? (
                  <dl className={styles.progress} aria-label={`Your progress on ${s.title}`}>
                    <div>
                      <dt>Calls made</dt>
                      <dd>{s.progress.attempts}</dd>
                    </div>
                    <div>
                      <dt>Best score</dt>
                      <dd>{s.progress.bestScore}%</dd>
                    </div>
                    <div>
                      <dt>Latest call</dt>
                      <dd>
                        <Tag tone={LATEST_RESULT[s.progress.latest].tone}>{LATEST_RESULT[s.progress.latest].label}</Tag>
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className={styles.none}>You have not made this call yet.</p>
                )}
                <form action={action} className={styles.start}>
                  <input type="hidden" name="scenarioId" value={s.id} />
                  <SubmitButton variant="go" size="large" pendingLabel="Starting…">
                    Start the call
                    <VisuallyHidden> {s.title}</VisuallyHidden>
                  </SubmitButton>
                </form>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type FiltersProps = {
  scenarios: ScenarioCardData[];
  filters: CallFilters;
  /** How many cards the filters leave. */
  shown: number;
  onChange: (next: CallFilters) => void;
  onClear: () => void;
};

const FIRST_FILTER = 'filter-difficulty';

/**
 * Narrows the list as soon as a choice is made. Nothing else on the page changes and focus stays put,
 * and the count below the choices is announced, so screen reader users hear the effect.
 */
function Filters({ scenarios, filters, shown, onChange, onClear }: FiltersProps) {
  const headingId = useId();
  const counts = useMemo(() => countCallFilters(scenarios), [scenarios]);
  // Only worth offering when there is a mix; kept while it is set so it can be changed back.
  const showApproval = (counts.approval.draft > 0 && counts.approval.approved > 0) || filters.approval !== 'all';
  const set = <K extends keyof CallFilters>(key: K, value: CallFilters[K]) => onChange({ ...filters, [key]: value });
  const total = scenarios.length;

  return (
    <section aria-labelledby={headingId} className={styles.filters}>
      <h2 id={headingId} className={styles.filtersHeading}>
        Filter the calls
      </h2>
      <div className={styles.filterFields}>
        <Field
          label="Difficulty"
          name={FIRST_FILTER}
          as="select"
          value={filters.difficulty}
          onChange={e => set('difficulty', e.target.value as CallFilters['difficulty'])}
        >
          <option value="all">Any difficulty</option>
          <option value="easy">Easy ({counts.difficulty.easy})</option>
          <option value="medium">Medium ({counts.difficulty.medium})</option>
          <option value="hard">Hard ({counts.difficulty.hard})</option>
        </Field>
        {showApproval && (
          <Field
            label="Approved or draft"
            name="filter-approval"
            as="select"
            value={filters.approval}
            onChange={e => set('approval', e.target.value as CallFilters['approval'])}
          >
            <option value="all">Approved and drafts</option>
            <option value="approved">Approved only ({counts.approval.approved})</option>
            <option value="draft">Drafts only ({counts.approval.draft})</option>
          </Field>
        )}
        <Field
          label="Your calls"
          name="filter-progress"
          as="select"
          value={filters.progress}
          onChange={e => set('progress', e.target.value as CallFilters['progress'])}
        >
          <option value="all">Done and not tried yet</option>
          <option value="todo">Not tried yet ({counts.progress.todo})</option>
          <option value="done">Done ({counts.progress.done})</option>
        </Field>
      </div>
      <div className={styles.filterSummary}>
        <p role="status" aria-live="polite" className={styles.filterCount}>
          {shown === total ? `Showing all ${total} calls.` : `Showing ${shown} of ${total} calls.`}
        </p>
        {isFiltered(filters) && (
          <Button variant="link" onClick={onClear}>
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}
