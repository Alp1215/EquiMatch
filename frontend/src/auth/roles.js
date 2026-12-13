// EDU-43: the two demo roles and where each one lands after login.
export const ROLES = ['student', 'coordinator'];

export const DASHBOARD = {
  student: '/student',
  coordinator: '/coordinator',
};

export const isValidRole = (role) => ROLES.includes(role);

// Path to open after login: the page the user tried to open (if their role
// may see it), otherwise the role's own dashboard.
export function landingPath(role, from) {
  if (!isValidRole(role)) return '/login';
  const dashboard = DASHBOARD[role];
  if (!from || from === '/login' || from === '/') return dashboard;
  const otherRole = ROLES.find((r) => r !== role);
  if (from.startsWith(DASHBOARD[otherRole])) return dashboard;
  return from;
}
