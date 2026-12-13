import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getStoredRole, isValidRole, landingPath, ROLE_STORAGE_KEY } from './roles.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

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

describe('EDU-41 & EDU-44 login and logout for both roles', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  afterEach(() => {
    globalThis.localStorage.clear();
  });

  it('logs in as student, persists role, and clears it on logout', () => {
    localStorage.setItem(ROLE_STORAGE_KEY, 'student');
    expect(getStoredRole()).toBe('student');
    expect(landingPath(getStoredRole())).toBe('/student');

    localStorage.removeItem(ROLE_STORAGE_KEY);
    expect(getStoredRole()).toBeNull();
    expect(landingPath(getStoredRole())).toBe('/login');
  });

  it('logs in as coordinator, persists role, and clears it on logout', () => {
    localStorage.setItem(ROLE_STORAGE_KEY, 'coordinator');
    expect(getStoredRole()).toBe('coordinator');
    expect(landingPath(getStoredRole())).toBe('/coordinator');

    localStorage.removeItem(ROLE_STORAGE_KEY);
    expect(getStoredRole()).toBeNull();
    expect(landingPath(getStoredRole())).toBe('/login');
  });

  it('switches cleanly from student to coordinator after logout', () => {
    localStorage.setItem(ROLE_STORAGE_KEY, 'student');
    expect(getStoredRole()).toBe('student');

    localStorage.removeItem(ROLE_STORAGE_KEY);
    expect(getStoredRole()).toBeNull();

    localStorage.setItem(ROLE_STORAGE_KEY, 'coordinator');
    expect(getStoredRole()).toBe('coordinator');
    expect(landingPath(getStoredRole())).toBe('/coordinator');
  });

  it('ignores invalid stored roles and falls back to login', () => {
    localStorage.setItem(ROLE_STORAGE_KEY, 'superadmin');
    expect(getStoredRole()).toBeNull();
    expect(landingPath(getStoredRole())).toBe('/login');
  });
});