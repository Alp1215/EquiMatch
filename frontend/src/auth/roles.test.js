import { describe, expect, it } from 'vitest';
import { isValidRole, landingPath } from './roles.js';

describe('EDU-43 landingPath', () => {
  it('sends each role to its own dashboard', () => {
    expect(landingPath('student')).toBe('/student');
    expect(landingPath('coordinator')).toBe('/coordinator');
  });

  it('returns to the page the user tried to open', () => {
    expect(landingPath('student', '/archive?q=data')).toBe('/archive?q=data');
    expect(landingPath('coordinator', '/coordinator/records/new')).toBe('/coordinator/records/new');
  });

  it("never opens the other role's pages", () => {
    expect(landingPath('student', '/coordinator/records/new')).toBe('/student');
    expect(landingPath('coordinator', '/student/ai')).toBe('/coordinator');
  });

  it('rejects unknown roles', () => {
    expect(isValidRole('admin')).toBe(false);
    expect(landingPath('admin')).toBe('/login');
  });
});
