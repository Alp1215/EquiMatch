// Minimal role store so the login page (EDU-43) and routing (EDU-53) work.
// Alperen owns keeping the role in the session + sending it to the API (EDU-42)
// and logout (EDU-41); extend or replace this file in those subtasks.
import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'equimatch.role';
const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(() => localStorage.getItem(STORAGE_KEY));

  const setRole = (newRole) => {
    if (newRole) localStorage.setItem(STORAGE_KEY, newRole);
    else localStorage.removeItem(STORAGE_KEY);
    setRoleState(newRole);
  };

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
