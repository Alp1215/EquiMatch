// EDU-66: validation rules for the "Add record" form (story EDU-25).
// Acceptance criteria: all fields are required except the coordinator note,
// and ECTS must be a positive number.

export const required = (label) => (value) =>
  value === null || value === undefined || String(value).trim() === '' ? `${label} is required` : null;

export const positiveEcts = (value) => {
  if (value === '' || value === null || value === undefined) return 'Host course ECTS is required';
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return 'ECTS must be a positive number';
  if (number > 30) return 'ECTS cannot be more than 30 for one course';
  return null;
};

// "2025-2026": second year must be the first year + 1
export const academicYear = (value) => {
  if (!String(value ?? '').trim()) return 'Academic year is required';
  const match = /^(\d{4})\s*[-/]\s*(\d{4})$/.exec(String(value).trim());
  return match && Number(match[2]) === Number(match[1]) + 1 ? null : 'Use the format 2025-2026';
};

export const recordValidators = {
  universityId: required('Partner university'),
  department: required('Department'),
  hostCourseCode: required('Host course code'),
  hostCourseName: required('Host course name'),
  hostEcts: positiveEcts,
  ostimCourseId: required('OSTİM course'),
  decision: required('Decision'),
  academicYear,
  // note is optional
};

// Clean the form values into the body sent to POST /api/equivalences
export function toRecordPayload(values) {
  const year = /^(\d{4})\s*[-/]\s*(\d{4})$/.exec(values.academicYear.trim());
  return {
    universityId: Number(values.universityId),
    department: values.department,
    hostCourseCode: values.hostCourseCode.trim().toUpperCase(),
    hostCourseName: values.hostCourseName.trim(),
    hostEcts: Number(values.hostEcts),
    ostimCourseId: Number(values.ostimCourseId),
    decision: values.decision,
    academicYear: year ? `${year[1]}-${year[2]}` : values.academicYear.trim(),
    note: values.note.trim(),
  };
}
