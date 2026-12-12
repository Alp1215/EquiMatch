// EDU-49: text matching for the archive search (story EDU-14).
// "data min" must find "Data Mining", "seng301" must find "SENG 301".
// The backend search (EDU-48) should behave the same way.

// Lower-case, drop accents and Turkish dotted/dotless i differences.
export function normalize(text) {
  return String(text ?? '')
    .replace(/[İIı]/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// True when every word of the query appears somewhere in the given fields
// (in any order). Spaces are also ignored, so course codes match either way.
export function matchesQuery(query, fields) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fields.map(normalize).join(' | ');
  const compact = haystack.replace(/ /g, '');
  const wholeQuery = normalize(query).replace(/ /g, '');
  if (compact.includes(wholeQuery)) return true;
  return words.every((word) => haystack.includes(word));
}

// Searchable text of one archive record (host and OSTİM course name/code).
export const recordSearchFields = (r) => [r.hostCourseName, r.hostCourseCode, r.ostimCourse?.name, r.ostimCourse?.code];

// URL query string <-> filter object, so a search can be shared or bookmarked.
export const EMPTY_FILTERS = { q: '', universityId: null, department: null, decision: null };

export function filtersFromParams(params) {
  return {
    q: params.get('q') || '',
    universityId: params.get('university') || null,
    department: params.get('department') || null,
    decision: ['approved', 'rejected'].includes(params.get('decision')) ? params.get('decision') : null,
  };
}

export function filtersToParams(filters) {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.universityId) params.set('university', filters.universityId);
  if (filters.department) params.set('department', filters.department);
  if (filters.decision) params.set('decision', filters.decision);
  return params;
}
