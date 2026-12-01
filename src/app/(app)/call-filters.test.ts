import { describe, expect, it } from 'vitest';
import { NO_FILTERS, callFiltersQuery, countCallFilters, isFiltered, matchesCallFilters, parseCallFilters, type Filterable } from './call-filters';

const cards: (Filterable & { id: string })[] = [
  { id: 'easy-approved-done', difficulty: 'easy', approved: true, progress: { attempts: 1 } },
  { id: 'easy-draft-todo', difficulty: 'easy', approved: false, progress: null },
  { id: 'medium-approved-todo', difficulty: 'medium', approved: true, progress: null },
  { id: 'hard-approved-done', difficulty: 'hard', approved: true, progress: { attempts: 3 } },
  { id: 'hard-draft-done', difficulty: 'hard', approved: false, progress: { attempts: 2 } },
];
const ids = (f: Parameters<typeof matchesCallFilters>[1]) => cards.filter(c => matchesCallFilters(c, f)).map(c => c.id);

describe('call filters', () => {
  it('shows everything when nothing is chosen', () => {
    expect(ids(NO_FILTERS)).toHaveLength(cards.length);
    expect(isFiltered(NO_FILTERS)).toBe(false);
  });

  it('filters by difficulty, approval and whether the call has been made', () => {
    expect(ids({ ...NO_FILTERS, difficulty: 'hard' })).toEqual(['hard-approved-done', 'hard-draft-done']);
    expect(ids({ ...NO_FILTERS, approval: 'draft' })).toEqual(['easy-draft-todo', 'hard-draft-done']);
    expect(ids({ ...NO_FILTERS, approval: 'approved' })).toEqual(['easy-approved-done', 'medium-approved-todo', 'hard-approved-done']);
    expect(ids({ ...NO_FILTERS, progress: 'todo' })).toEqual(['easy-draft-todo', 'medium-approved-todo']);
    expect(ids({ ...NO_FILTERS, progress: 'done' })).toEqual(['easy-approved-done', 'hard-approved-done', 'hard-draft-done']);
  });

  it('combines filters: a card must match all of them', () => {
    expect(ids({ difficulty: 'hard', approval: 'draft', progress: 'done' })).toEqual(['hard-draft-done']);
    expect(ids({ difficulty: 'medium', approval: 'all', progress: 'done' })).toEqual([]);
  });

  it('counts what each choice would show on its own', () => {
    expect(countCallFilters(cards)).toEqual({
      difficulty: { easy: 2, medium: 1, hard: 2 },
      approval: { approved: 3, draft: 2 },
      progress: { todo: 2, done: 3 },
    });
  });

  it('reads the page address, ignoring anything it does not know', () => {
    expect(parseCallFilters({ difficulty: 'hard', approval: 'draft', progress: 'todo' })).toEqual({
      difficulty: 'hard',
      approval: 'draft',
      progress: 'todo',
    });
    expect(parseCallFilters({ difficulty: 'impossible', approval: undefined, progress: ['done', 'todo'] })).toEqual({
      difficulty: 'all',
      approval: 'all',
      progress: 'done',
    });
    expect(parseCallFilters({})).toEqual(NO_FILTERS);
  });

  it('writes only the filters that are set into the address, and round-trips', () => {
    expect(callFiltersQuery(NO_FILTERS)).toBe('');
    const f = { difficulty: 'easy', approval: 'all', progress: 'todo' } as const;
    expect(callFiltersQuery(f)).toBe('?difficulty=easy&progress=todo');
    expect(parseCallFilters(Object.fromEntries(new URLSearchParams(callFiltersQuery(f))))).toEqual(f);
  });
});
