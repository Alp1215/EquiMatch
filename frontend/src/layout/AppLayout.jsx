// EDU-53: shared layout (header + page area) for every page after login.
import { AppShell, Badge, Button, Group, Title } from '@mantine/core';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';
import { menuFor } from '../auth/menu.js';

export default function AppLayout() {
  const { role, logout: clearRole } = useRole();
  const navigate = useNavigate();

  const logout = () => {
    clearRole();
    navigate('/login', { replace: true });
  };
  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="lg" wrap="nowrap">
            <Title order={3}>EquiMatch</Title>
            {menuFor(role).map((link) => (
              <Button key={link.to} component={NavLink} to={link.to} end variant="subtle" size="compact-sm">
                {link.label}
              </Button>
            ))}
          </Group>
          <Group gap="sm" wrap="nowrap">
            {role && <Badge variant="light">{role}</Badge>}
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
