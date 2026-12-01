/**
 * The filters on "Choose a call": by difficulty, by whether a clinician has approved the scenario,
 * and by whether the person has made the call yet. Pure, so the page (server) and the list
 * (browser) agree, and so it can be tested. The choice is kept in the page address, for example
 * `/?difficulty=hard&progress=todo`, so it survives a reload and the Back button.
 */

export const DIFFICULTY_FILTERS = ['all', 'easy', 'medium', 'hard'] as const;
export const APPROVAL_FILTERS = ['all', 'approved', 'draft'] as const;
/** `todo`: no assessed call on it yet. `done`: at least one. */
export const PROGRESS_FILTERS = ['all', 'todo', 'done'] as const;

export type CallFilters = {
  difficulty: (typeof DIFFICULTY_FILTERS)[number];
  approval: (typeof APPROVAL_FILTERS)[number];
  progress: (typeof PROGRESS_FILTERS)[number];
};

export const NO_FILTERS: CallFilters = { difficulty: 'all', approval: 'all', progress: 'all' };

/** What a card needs for filtering. */
export type Filterable = {
  difficulty: 'easy' | 'medium' | 'hard';
  approved: boolean;
  progress: unknown | null;
};

type Params = Record<string, string | string[] | undefined>;

function pick<T extends string>(allowed: readonly T[], raw: string | string[] | undefined): T {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return allowed.includes(value as T) ? (value as T) : allowed[0];
}

/** Reads the filters from the page address. Anything unknown means "all". */
export function parseCallFilters(params: Params): CallFilters {
  return {
    difficulty: pick(DIFFICULTY_FILTERS, params.difficulty),
    approval: pick(APPROVAL_FILTERS, params.approval),
    progress: pick(PROGRESS_FILTERS, params.progress),
  };
}

/** The query string for the address bar: only the filters that are set, in a fixed order. */
export function callFiltersQuery(filters: CallFilters): string {
  const q = new URLSearchParams();
  if (filters.difficulty !== 'all') q.set('difficulty', filters.difficulty);
  if (filters.approval !== 'all') q.set('approval', filters.approval);
  if (filters.progress !== 'all') q.set('progress', filters.progress);
  const s = q.toString();
  return s ? `?${s}` : '';
}

export function isFiltered(filters: CallFilters): boolean {
  return filters.difficulty !== 'all' || filters.approval !== 'all' || filters.progress !== 'all';
}

export function matchesCallFilters(card: Filterable, filters: CallFilters): boolean {
  if (filters.difficulty !== 'all' && card.difficulty !== filters.difficulty) return false;
  if (filters.approval === 'approved' && !card.approved) return false;
  if (filters.approval === 'draft' && card.approved) return false;
  if (filters.progress === 'todo' && card.progress !== null) return false;
  if (filters.progress === 'done' && card.progress === null) return false;
  return true;
}

/** How many cards each choice would match on its own, for the numbers beside each option. */
export function countCallFilters(cards: Filterable[]) {
  const count = (test: (c: Filterable) => boolean) => cards.filter(test).length;
  return {
    difficulty: { easy: count(c => c.difficulty === 'easy'), medium: count(c => c.difficulty === 'medium'), hard: count(c => c.difficulty === 'hard') },
    approval: { approved: count(c => c.approved), draft: count(c => !c.approved) },
    progress: { todo: count(c => c.progress === null), done: count(c => c.progress !== null) },
  };
}
