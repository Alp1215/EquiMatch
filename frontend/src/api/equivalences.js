// API calls for the equivalence archive.
// Endpoint names below are a proposal: agree on them with Alperen (EDU-48)
// and Alptuğ (EDU-65) and change only this file if they differ.
import { apiFetch, USE_MOCK } from './client.js';
import * as mock from './mockData.js';
import { matchesQuery, recordSearchFields } from '../utils/search.js';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

function toRecord(e) {
  return {
    ...e,
    university: mock.universities.find((u) => u.id === e.universityId)?.name,
    ostimCourse: mock.ostimCourses.find((c) => c.id === e.ostimCourseId),
  };
}

// GET /api/universities -> [{ id, name }]
export async function getUniversities() {
  if (USE_MOCK) return mock.universities;
  return apiFetch('/api/universities');
}

// GET /api/departments -> ["Software Engineering", ...]
export async function getDepartments() {
  if (USE_MOCK) return mock.departments;
  return apiFetch('/api/departments');
}

// GET /api/courses/ostim -> [{ id, code, name, ects }]
export async function getOstimCourses() {
  if (USE_MOCK) return mock.ostimCourses;
  return apiFetch('/api/courses/ostim');
}

// GET /api/equivalences?q=&university_id=&department=&decision=
// -> [{ id, university, department, hostCourseCode, hostCourseName, hostEcts,
//       ostimCourse: { code, name, ects }, decision, academicYear, note }]
export async function searchEquivalences({ q, universityId, department, decision }) {
  if (USE_MOCK) {
    await delay();
    return mock.equivalences
      .map(toRecord)
      .filter((r) => !universityId || String(r.universityId) === String(universityId))
      .filter((r) => !department || r.department === department)
      .filter((r) => !decision || r.decision === decision)
      // partial match on host or OSTİM course name/code ("data min" finds "Data Mining")
      .filter((r) => matchesQuery(q, recordSearchFields(r)))
      // newest academic year first
      .sort((a, b) => b.academicYear.localeCompare(a.academicYear) || b.id - a.id);
  }
  const params = new URLSearchParams();
  if (q?.trim()) params.set('q', q.trim());
  if (universityId) params.set('university_id', universityId);
  if (department) params.set('department', department);
  if (decision) params.set('decision', decision);
  return apiFetch(`/api/equivalences?${params.toString()}`);
}

// POST /api/equivalences (coordinator only) -> created record
export async function createEquivalence(record) {
  if (USE_MOCK) {
    await delay();
    const created = { ...record, id: mock.equivalences.length + 1 };
    mock.equivalences.push(created);
    return toRecord(created);
  }
  return apiFetch('/api/equivalences', { method: 'POST', body: JSON.stringify(record) });
}
