// EDU-53: shared layout (header + page area) for every page after login.
import { AppShell, Badge, Button, Group, Title } from '@mantine/core';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';

// Role-based menu (show/hide by role) is Hüseyin Mete's subtask under EDU-12;
// this list is the starting point for it.
const LINKS = {
  student: [
    { to: '/student', label: 'Dashboard' },
    { to: '/archive', label: 'Search archive' },
    { to: '/student/ai', label: 'AI suggestions' },
    { to: '/student/request', label: 'My request' },
  ],
  coordinator: [
    { to: '/coordinator', label: 'Dashboard' },
    { to: '/archive', label: 'Search archive' },
    { to: '/coordinator/requests', label: 'Pending requests' },
    { to: '/coordinator/records/new', label: 'Add record' },
  ],
};

export default function AppLayout() {
  const { role, setRole } = useRole();
  const navigate = useNavigate();

  const logout = () => {
    setRole(null); // full logout behaviour: EDU-41 (Alperen)
    navigate('/login');
  };

  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="lg" wrap="nowrap">
            <Title order={3}>EquiMatch</Title>
            {(LINKS[role] || []).map((link) => (
              <Button key={link.to} component={NavLink} to={link.to} end variant="subtle" size="compact-sm">
                {link.label}
              </Button>
            ))}
          </Group>
          <Group gap="sm" wrap="nowrap">
            <Badge variant="light">{role}</Badge>
            <Button variant="default" size="compact-sm" onClick={logout}>
              Log out
            </Button>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
