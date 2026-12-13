// Minimal role store so the login page (EDU-43) and routing (EDU-53) work.
// The role is kept in localStorage, so it survives a page reload and stays
// until the user logs out (EDU-11 acceptance criterion).
import { createContext, useContext, useState } from 'react';
import { getStoredRole, isValidRole, ROLE_STORAGE_KEY } from './roles.js';

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(getStoredRole);

  const setRole = (newRole) => {
    if (isValidRole(newRole)) {
      localStorage.setItem(ROLE_STORAGE_KEY, newRole);
      setRoleState(newRole);
    } else {
      localStorage.removeItem(ROLE_STORAGE_KEY);
      setRoleState(null);
    }
  };

  // EDU-41: clear stored role and reset session state on logout
  const logout = () => {
    localStorage.removeItem(ROLE_STORAGE_KEY);
    setRoleState(null);
  };

  return (
    <RoleContext.Provider value={{ role, setRole, logout }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
