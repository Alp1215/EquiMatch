// Minimal role store so the login page (EDU-43) and routing (EDU-53) work.
// The role is kept in localStorage, so it survives a page reload and stays
// until the user logs out (EDU-11 acceptance criterion).
// Alperen owns sending the role to the API (EDU-42) and logout (EDU-41);
// extend or replace this file in those subtasks.
import { createContext, useContext, useState } from 'react';
import { isValidRole } from './roles.js';

const STORAGE_KEY = 'equimatch.role';
const RoleContext = createContext(null);

function readStoredRole() {
  const stored = localStorage.getItem(STORAGE_KEY);
  // Ignore anything that is not a known role (e.g. an old or edited value)
  return isValidRole(stored) ? stored : null;
}

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(readStoredRole);

  const setRole = (newRole) => {
    if (isValidRole(newRole)) localStorage.setItem(STORAGE_KEY, newRole);
    else localStorage.removeItem(STORAGE_KEY);
    setRoleState(isValidRole(newRole) ? newRole : null);
  };

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
