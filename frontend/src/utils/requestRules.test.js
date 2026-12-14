import { describe, expect, it } from 'vitest';
import {
  academicYearOf, addPair, archiveRecordsFrom, decisionProblems, ectsDiffers,
  aiPairProblems, isEditable, pairFromAiSuggestion, removePair, samePair, submitProblems,
} from './requestRules.js';

const pair = { universityId: 1, hostCourseCode: 'eic0045', hostCourseName: 'Data Mining', hostEcts: 6, ostimCourseId: 1, ostimCourse: { ects: 6 } };

describe('EDU-69 course pairs', () => {
  it('adds a pair and gives it an id with no decision', () => {
    const { items, added } = addPair([], pair);
    expect(added).toBe(true);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 1, decision: null });
  });

  it('does not add the same pair twice (code case and spaces ignored)', () => {
    const first = addPair([], pair).items;
    const again = addPair(first, { ...pair, hostCourseCode: ' EIC0045 ', universityId: '1' });
    expect(again.added).toBe(false);
    expect(again.items).toHaveLength(1);
  });

  it('treats a different OSTİM course as a new pair', () => {
    expect(samePair(pair, { ...pair, ostimCourseId: 2 })).toBe(false);
  });

  it('removes a pair by id', () => {
    const items = addPair(addPair([], pair).items, { ...pair, ostimCourseId: 2 }).items;
    expect(removePair(items, 1).map((i) => i.id)).toEqual([2]);
  });
});

describe('EDU-26 submit rules', () => {
  const draft = { status: 'draft', studentName: 'Ada', studentNo: '230208047', items: [pair] };

  it('allows a complete draft', () => {
    expect(submitProblems(draft)).toEqual([]);
  });

  it('needs a name, a valid student number and at least one pair', () => {
    expect(submitProblems({ status: 'draft', studentName: ' ', studentNo: '12a', items: [] })).toEqual([
      'Enter your name', 'Enter a valid student number', 'Add at least one course pair',
    ]);
  });

  it('locks a submitted request', () => {
    expect(isEditable({ ...draft, status: 'submitted' })).toBe(false);
    expect(submitProblems({ ...draft, status: 'submitted' })).toContain('This request was already submitted');
  });
});

describe('EDU-27 decision rules', () => {
  it('needs a decision for every pair', () => {
    expect(decisionProblems([{ decision: 'approved' }, { decision: null }], '')).toEqual([
      '1 course pair(s) still need a decision',
    ]);
  });

  it('needs a comment when something is rejected', () => {
    expect(decisionProblems([{ decision: 'rejected' }], '  ')).toEqual([
      'Add a comment for the student explaining the rejection',
    ]);
    expect(decisionProblems([{ decision: 'rejected' }], 'Content differs')).toEqual([]);
    expect(decisionProblems([{ decision: 'approved' }], '')).toEqual([]);
  });

  it('flags ECTS differences', () => {
    expect(ectsDiffers(pair)).toBe(false);
    expect(ectsDiffers({ ...pair, hostEcts: 4 })).toBe(true);
  });

  it('turns decided pairs into archive records (EDU-73)', () => {
    const req = { id: 7, items: [{ ...pair, decision: 'approved' }, { ...pair, ostimCourseId: 2, decision: 'rejected' }] };
    const records = archiveRecordsFrom(req, '2026-2027');
    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({ hostCourseCode: 'EIC0045', decision: 'approved', academicYear: '2026-2027', note: 'From request #7' });
  });

  it('works out the academic year', () => {
    expect(academicYearOf(new Date(2026, 11, 12))).toBe('2026-2027');
    expect(academicYearOf(new Date(2027, 2, 1))).toBe('2026-2027');
  });
});

describe('EDU-70 add from AI suggestions', () => {
  const host = { universityId: '2', hostCourseCode: ' inf-201 ', hostCourseName: 'Relational Databases ', hostEcts: 6 };
  const suggestion = { ostimCourse: { id: 7, code: 'SENG 204', name: 'Database Systems', ects: 6 }, similarity: 0.24 };

  it('lists what the form still needs', () => {
    expect(aiPairProblems({ hostCourseName: 'X' })).toEqual(['partner university', 'course code', 'ECTS']);
    expect(aiPairProblems(host)).toEqual([]);
  });

  it('builds a request item the request API accepts', () => {
    const pair = pairFromAiSuggestion(host, suggestion, 'Lublin University of Technology');
    expect(pair).toMatchObject({
      universityId: 2,
      hostCourseCode: 'INF-201',
      hostCourseName: 'Relational Databases',
      hostEcts: 6,
      ostimCourseId: 7,
      source: 'manual',
    });
  });

  it('is treated as the same pair as an archive item with the same courses', () => {
    const pair = pairFromAiSuggestion(host, suggestion, 'Lublin');
    const archive = { universityId: 2, hostCourseCode: 'INF-201', ostimCourseId: 7 };
    expect(addPair([{ ...archive, id: 1 }], pair).added).toBe(false);
  });
});
