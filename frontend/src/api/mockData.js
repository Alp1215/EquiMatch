// Demo data used while VITE_USE_MOCK=true, so the pages work before the
// backend (EDU-48 search API, EDU-65 records API) is ready.
export const universities = [
  { id: 1, name: 'University of Porto' },
  { id: 2, name: 'Warsaw University of Technology' },
  { id: 3, name: 'Technical University of Munich' },
];

export const departments = ['Software Engineering', 'Computer Engineering'];

export const ostimCourses = [
  { id: 1, code: 'SENG 301', name: 'Data Mining', ects: 6 },
  { id: 2, code: 'SENG 330', name: 'Software Project Management', ects: 5 },
  { id: 3, code: 'SENG 204', name: 'Database Systems', ects: 6 },
  { id: 4, code: 'SENG 210', name: 'Object-Oriented Programming', ects: 6 },
];

export const equivalences = [
  { id: 1, universityId: 1, department: 'Software Engineering', hostCourseCode: 'EIC0045', hostCourseName: 'Data Mining and Knowledge Discovery', hostEcts: 6, ostimCourseId: 1, decision: 'approved', academicYear: '2024-2025', note: '' },
  { id: 2, universityId: 2, department: 'Software Engineering', hostCourseCode: 'PZSP2', hostCourseName: 'Team Software Project', hostEcts: 4, ostimCourseId: 2, decision: 'approved', academicYear: '2024-2025', note: 'ECTS difference accepted' },
  { id: 3, universityId: 3, department: 'Computer Engineering', hostCourseCode: 'IN0008', hostCourseName: 'Fundamentals of Databases', hostEcts: 6, ostimCourseId: 3, decision: 'approved', academicYear: '2023-2024', note: '' },
  { id: 4, universityId: 3, department: 'Software Engineering', hostCourseCode: 'IN0002', hostCourseName: 'Introduction to Software Engineering', hostEcts: 5, ostimCourseId: 2, decision: 'rejected', academicYear: '2023-2024', note: 'Content overlap below 50%' },
];

// Records added with the "Add record" form (EDU-66) are kept in localStorage,
// so in the demo they stay in the archive search after a page reload.
const ADDED_KEY = 'equimatch.mock.addedRecords';

function loadAdded() {
  try {
    const added = JSON.parse(localStorage.getItem(ADDED_KEY) || '[]');
    return Array.isArray(added) ? added : [];
  } catch {
    return [];
  }
}

equivalences.push(...loadAdded());

export function addEquivalence(record) {
  const created = { ...record, id: Math.max(0, ...equivalences.map((e) => e.id)) + 1 };
  equivalences.push(created);
  try {
    localStorage.setItem(ADDED_KEY, JSON.stringify([...loadAdded(), created]));
  } catch {
    // storage full or blocked: the record still stays until the page reloads
  }
  return created;
}
