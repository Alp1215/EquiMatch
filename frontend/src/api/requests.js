// EDU-26 / EDU-27: API calls for equivalence requests.
// Endpoint names are a proposal for Alptuğ (EDU-67, EDU-68, EDU-71); if they
// differ, change only this file. With VITE_USE_MOCK=true requests are kept in
// localStorage, so in the demo a request sent as a student shows up for the
// coordinator in the same browser.
import { apiFetch, USE_MOCK } from './client.js';
import { createEquivalence } from './equivalences.js';
import { STATUS, academicYearOf, archiveRecordsFrom } from '../utils/requestRules.js';

const KEY = 'equimatch.mock.requests';
const DRAFT_KEY = 'equimatch.mock.myRequestId';
const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage blocked: changes last until reload
  }
}

function upsert(request) {
  const list = load().filter((r) => r.id !== request.id);
  save([...list, request]);
  return request;
}

const emptyDraft = () => ({ id: null, status: STATUS.draft, studentName: '', studentNo: '', items: [] });

// GET /api/requests/me -> the student's latest request (draft or submitted)
export async function getMyRequest() {
  if (USE_MOCK) {
    await delay();
    const id = Number(localStorage.getItem(DRAFT_KEY));
    return load().find((r) => r.id === id) || emptyDraft();
  }
  return apiFetch('/api/requests/me');
}

// PUT /api/requests/me (draft only) -> saved draft
export async function saveMyDraft(draft) {
  if (USE_MOCK) {
    const id = draft.id ?? Math.max(0, ...load().map((r) => r.id)) + 1;
    localStorage.setItem(DRAFT_KEY, String(id));
    return upsert({ ...draft, id, status: STATUS.draft });
  }
  return apiFetch('/api/requests/me', { method: 'PUT', body: JSON.stringify(draft) });
}

// POST /api/requests/me/submit -> submitted request
export async function submitMyRequest(draft) {
  if (USE_MOCK) {
    await delay();
    const saved = await saveMyDraft(draft);
    return upsert({ ...saved, status: STATUS.submitted, submittedAt: new Date().toISOString() });
  }
  return apiFetch('/api/requests/me/submit', { method: 'POST', body: JSON.stringify(draft) });
}

// Start a new draft after a decided request (student side)
export function startNewRequest() {
  localStorage.removeItem(DRAFT_KEY);
  return emptyDraft();
}

// GET /api/requests?status=submitted (coordinator) -> oldest first
export async function getPendingRequests() {
  if (USE_MOCK) {
    await delay();
    return load()
      .filter((r) => r.status === STATUS.submitted)
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  }
  return apiFetch('/api/requests?status=submitted');
}

// GET /api/requests/:id (coordinator)
export async function getRequest(id) {
  if (USE_MOCK) {
    await delay();
    const found = load().find((r) => String(r.id) === String(id));
    if (!found) throw new Error('Request not found');
    return found;
  }
  return apiFetch(`/api/requests/${id}`);
}

// POST /api/requests/:id/decision { items: [{ id, decision }], comment }
// The backend also writes each decided pair to the archive (EDU-73).
export async function decideRequest(id, items, comment) {
  if (USE_MOCK) {
    await delay();
    const request = await getRequest(id);
    if (request.status !== STATUS.submitted) throw new Error('This request was already decided');
    const decisions = new Map(items.map((i) => [i.id, i.decision]));
    const decided = {
      ...request,
      status: STATUS.decided,
      decidedAt: new Date().toISOString(),
      coordinatorComment: comment.trim(),
      items: request.items.map((i) => ({ ...i, decision: decisions.get(i.id) ?? null })),
    };
    for (const record of archiveRecordsFrom(decided, academicYearOf())) await createEquivalence(record);
    return upsert(decided);
  }
  return apiFetch(`/api/requests/${id}/decision`, {
    method: 'POST',
    body: JSON.stringify({ items: items.map(({ id: itemId, decision }) => ({ id: itemId, decision })), comment }),
  });
}
