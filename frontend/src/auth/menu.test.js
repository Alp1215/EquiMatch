import { describe, expect, it } from 'vitest';
import { MENU_ITEMS, menuFor } from './menu.js';
import { ROLES } from './roles.js';

const paths = (role) => menuFor(role).map((item) => item.to);

describe('EDU-47 menuFor', () => {
  it('shows students only student and shared pages', () => {
    expect(paths('student')).toEqual(['/student', '/archive', '/student/ai', '/student/request']);
  });

  it('shows coordinators only coordinator and shared pages', () => {
    expect(paths('coordinator')).toEqual([
      '/coordinator',
      '/archive',
      '/coordinator/requests',
      '/coordinator/records/new',
    ]);
  });

  it('never shows a role the other role\'s pages', () => {
    expect(paths('student').some((p) => p.startsWith('/coordinator'))).toBe(false);
    expect(paths('coordinator').some((p) => p.startsWith('/student'))).toBe(false);
  });

  it('shows nothing when logged out or for an unknown role', () => {
    expect(menuFor(null)).toEqual([]);
    expect(menuFor(undefined)).toEqual([]);
    expect(menuFor('admin')).toEqual([]);
  });

  it('only uses known roles', () => {
    for (const item of MENU_ITEMS) {
      expect(item.roles.length).toBeGreaterThan(0);
      for (const r of item.roles) expect(ROLES).toContain(r);
    }
  });
});
