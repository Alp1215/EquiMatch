// EDU-43: role-selection demo login (story EDU-11).
// Acceptance criteria (EDU-11):
// - two buttons: "Continue as Student" and "Continue as Coordinator"
// - the chosen role is kept until the user logs out (see RoleContext)
// - after login, each role lands on its own dashboard
import { Button, Center, Paper, Stack, Text, Title } from '@mantine/core';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';
import { landingPath } from '../auth/roles.js';

const OPTIONS = [
  {
    role: 'student',
    label: 'Continue as Student',
    hint: 'Search past equivalences, get AI suggestions and send a request.',
    variant: 'filled',
  },
  {
    role: 'coordinator',
    label: 'Continue as Coordinator',
    hint: 'Review student requests and add past decisions to the archive.',
    variant: 'outline',
  },
];

export default function LoginPage() {
  const { role, setRole } = useRole();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  // Already logged in: skip the login page until the user logs out
  if (role) return <Navigate to={landingPath(role, from)} replace />;

  const choose = (newRole) => {
    setRole(newRole);
    navigate(landingPath(newRole, from), { replace: true });
  };

  return (
    <Center mih="100vh" p="md">
      <Paper withBorder shadow="sm" p="xl" radius="md" w="100%" maw={440} component="main">
        <Stack>
          <Title order={1} size="h2" ta="center">EquiMatch</Title>
          <Text ta="center" c="dimmed">
            Erasmus course equivalence for OSTİM Technical University. Choose how you want to try the demo.
          </Text>
          {OPTIONS.map((option) => (
            <Stack key={option.role} gap={4}>
              <Button size="md" variant={option.variant} onClick={() => choose(option.role)}>
                {option.label}
              </Button>
              <Text size="xs" c="dimmed" ta="center">{option.hint}</Text>
            </Stack>
          ))}
          <Text size="xs" c="dimmed" ta="center">
            Demo login: no account is needed. Your role is kept until you log out.
          </Text>
        </Stack>
      </Paper>
    </Center>
  );
}
