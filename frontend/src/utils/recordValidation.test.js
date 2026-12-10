import { describe, expect, it } from 'vitest';
import { academicYear, positiveEcts, recordValidators, required, toRecordPayload } from './recordValidation.js';

describe('EDU-66 add-record validation', () => {
  it('requires every field except the note', () => {
    const fields = Object.keys(recordValidators);
    expect(fields).not.toContain('note');
    for (const field of fields) expect(recordValidators[field]('')).not.toBe(null);
  });

  it('treats whitespace as empty', () => {
    expect(required('Host course name')('   ')).toBe('Host course name is required');
  });

  it('accepts only positive ECTS', () => {
    expect(positiveEcts(6)).toBe(null);
    expect(positiveEcts(2.5)).toBe(null);
    expect(positiveEcts(0)).toBe('ECTS must be a positive number');
    expect(positiveEcts(-3)).toBe('ECTS must be a positive number');
    expect(positiveEcts(45)).not.toBe(null);
  });

  it('checks the academic year format', () => {
    expect(academicYear('2025-2026')).toBe(null);
    expect(academicYear('2025/2026')).toBe(null);
    expect(academicYear('2025-2027')).toBe('Use the format 2025-2026');
    expect(academicYear('2025')).toBe('Use the format 2025-2026');
  });

  it('cleans values before saving', () => {
    expect(
      toRecordPayload({
        universityId: '2', department: 'Software Engineering', hostCourseCode: ' pzsp2 ', hostCourseName: ' Team Project ',
        hostEcts: 4, ostimCourseId: '2', decision: 'approved', academicYear: '2025 / 2026', note: '  ',
      }),
    ).toEqual({
      universityId: 2, department: 'Software Engineering', hostCourseCode: 'PZSP2', hostCourseName: 'Team Project',
      hostEcts: 4, ostimCourseId: 2, decision: 'approved', academicYear: '2025-2026', note: '',
    });
  });
});
