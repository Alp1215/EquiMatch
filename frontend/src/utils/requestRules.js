// EDU-26 / EDU-27: rules for equivalence requests, kept free of React so they
// can be unit tested and reused when the real API (EDU-67, EDU-68, EDU-71) lands.
//
// A request: { id, studentName, studentNo, status, submittedAt, decidedAt,
//              coordinatorComment, items: [item] }
// An item:   { id, universityId, university, hostCourseCode, hostCourseName,
//              hostEcts, ostimCourseId, ostimCourse: { code, name, ects },
//              source: 'archive' | 'manual', archiveDecision, decision }

export const STATUS = { draft: 'draft', submitted: 'submitted', decided: 'decided' };
export const STATUS_LABEL = { draft: 'Draft', submitted: 'Waiting for review', decided: 'Decided' };

const norm = (s) => String(s ?? '').trim().toUpperCase();

// Two items are the same pair when they share partner university, host course
// code and OSTİM course.
export function samePair(a, b) {
  return (
    String(a.universityId) === String(b.universityId) &&
    norm(a.hostCourseCode) === norm(b.hostCourseCode) &&
    String(a.ostimCourseId) === String(b.ostimCourseId)
  );
}

export function hasPair(items, pair) {
  return items.some((item) => samePair(item, pair));
}

// Returns { items, added }; a duplicate pair is not added twice.
export function addPair(items, pair) {
  if (hasPair(items, pair)) return { items, added: false };
  const id = Math.max(0, ...items.map((i) => i.id || 0)) + 1;
  return { items: [...items, { ...pair, id, decision: null }], added: true };
}

export function removePair(items, id) {
  return items.filter((item) => item.id !== id);
}

// Draft items can be edited; a submitted or decided request is locked.
export const isEditable = (request) => !request || request.status === STATUS.draft;

// Problems that stop the student from submitting (empty list = OK).
export function submitProblems(request) {
  const problems = [];
  if (!isEditable(request)) problems.push('This request was already submitted');
  if (!String(request?.studentName ?? '').trim()) problems.push('Enter your name');
  if (!/^\d{6,12}$/.test(String(request?.studentNo ?? '').trim())) problems.push('Enter a valid student number');
  if (!request?.items?.length) problems.push('Add at least one course pair');
  return problems;
}

// ECTS difference worth flagging to the coordinator.
export const ectsDiffers = (item) =>
  item.ostimCourse?.ects != null && Number(item.hostEcts) !== Number(item.ostimCourse.ects);

// Problems that stop the coordinator from saving decisions.
export function decisionProblems(items, comment) {
  const problems = [];
  const undecided = items.filter((i) => i.decision !== 'approved' && i.decision !== 'rejected');
  if (undecided.length) problems.push(`${undecided.length} course pair(s) still need a decision`);
  if (items.some((i) => i.decision === 'rejected') && !String(comment ?? '').trim()) {
    problems.push('Add a comment for the student explaining the rejection');
  }
  return problems;
}

// Archive records to add after a decision (EDU-73): one per decided pair.
export function archiveRecordsFrom(request, academicYear) {
  return request.items
    .filter((i) => i.decision === 'approved' || i.decision === 'rejected')
    .map((i) => ({
      universityId: Number(i.universityId),
      department: i.department || 'Software Engineering',
      hostCourseCode: norm(i.hostCourseCode),
      hostCourseName: String(i.hostCourseName).trim(),
      hostEcts: Number(i.hostEcts),
      ostimCourseId: Number(i.ostimCourseId),
      decision: i.decision,
      academicYear,
      note: `From request #${request.id}`,
    }));
}

// "2026-12-12" -> "2026-2027" (academic year starts in September)
export function academicYearOf(date = new Date()) {
  const y = date.getFullYear();
  return date.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

// EDU-70: what the AI suggestions form still needs before a suggestion can be
// added to the request (the request API needs university, host code and ECTS).
export function aiPairProblems(hostCourse) {
  const problems = [];
  if (!hostCourse?.universityId) problems.push('partner university');
  if (!String(hostCourse?.hostCourseCode ?? '').trim()) problems.push('course code');
  if (!(Number(hostCourse?.hostEcts) > 0)) problems.push('ECTS');
  return problems;
}

// EDU-70: request item built from the AI form and one suggested OSTİM course.
export function pairFromAiSuggestion(hostCourse, suggestion, universityName) {
  const { ostimCourse, similarity } = suggestion;
  return {
    universityId: Number(hostCourse.universityId),
    university: universityName,
    hostCourseCode: String(hostCourse.hostCourseCode).trim().toUpperCase(),
    hostCourseName: String(hostCourse.hostCourseName).trim(),
    hostEcts: Number(hostCourse.hostEcts),
    ostimCourseId: ostimCourse.id,
    ostimCourse: { id: ostimCourse.id, code: ostimCourse.code, name: ostimCourse.name, ects: ostimCourse.ects },
    source: 'manual',
    aiSimilarity: similarity,
  };
}
