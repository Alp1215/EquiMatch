import { describe, expect, it } from 'vitest';
import { filtersFromParams, filtersToParams, matchesQuery, normalize } from './search.js';

const dataMining = ['Data Mining and Knowledge Discovery', 'EIC0045', 'Data Mining', 'SENG 301'];

describe('EDU-49 matchesQuery', () => {
  it('matches partial course names ("data min" finds "Data Mining")', () => {
    expect(matchesQuery('data min', dataMining)).toBe(true);
    expect(matchesQuery('DATA MIN', dataMining)).toBe(true);
  });

  it('matches words in any order', () => {
    expect(matchesQuery('mining data', dataMining)).toBe(true);
  });

  it('matches course codes with or without the space', () => {
    expect(matchesQuery('SENG 301', dataMining)).toBe(true);
    expect(matchesQuery('seng301', dataMining)).toBe(true);
    expect(matchesQuery('eic00', dataMining)).toBe(true);
  });

  it('ignores Turkish letters and accents', () => {
    expect(normalize('İSTATİSTİK')).toBe('istatistik');
    expect(matchesQuery('istatistik', ['Olasılık ve İstatistik'])).toBe(true);
  });

  it('does not match unrelated courses', () => {
    expect(matchesQuery('physics', dataMining)).toBe(false);
  });

  it('matches everything when the query is empty', () => {
    expect(matchesQuery('  ', dataMining)).toBe(true);
  });
});

describe('EDU-49 filters in the URL', () => {
  it('round-trips filters through the query string', () => {
    const filters = { q: 'data min', universityId: '1', department: 'Software Engineering', decision: 'approved' };
    expect(filtersFromParams(filtersToParams(filters))).toEqual(filters);
  });

  it('drops an unknown decision value', () => {
    expect(filtersFromParams(new URLSearchParams('decision=maybe')).decision).toBe(null);
  });
});
