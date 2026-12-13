// EDU-47: menu items and which roles may see each one.
// Keep `roles` in step with the <RequireRole> wrappers in App.jsx.
export const MENU_ITEMS = [
  { to: '/student', label: 'Dashboard', roles: ['student'] },
  { to: '/coordinator', label: 'Dashboard', roles: ['coordinator'] },
  { to: '/archive', label: 'Search archive', roles: ['student', 'coordinator'] },
  { to: '/student/ai', label: 'AI suggestions', roles: ['student'] },
  { to: '/student/request', label: 'My request', roles: ['student'] },
  { to: '/coordinator/requests', label: 'Pending requests', roles: ['coordinator'] },
  { to: '/coordinator/records/new', label: 'Add record', roles: ['coordinator'] },
];

// Menu items the given role may see. No role (logged out) or an unknown
// role sees nothing. Hiding a link is not access control: RequireRole and
// the backend (EDU-45) still guard the pages.
export function menuFor(role) {
  if (!role) return [];
  return MENU_ITEMS.filter((item) => item.roles.includes(role));
}
