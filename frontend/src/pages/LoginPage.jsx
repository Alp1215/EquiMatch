// EDU-43: role-selection demo login (story EDU-11).
import { Button, Center, Paper, Stack, Text, Title } from '@mantine/core';
import { useNavigate } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';

export default function LoginPage() {
  const { setRole } = useRole();
  const navigate = useNavigate();

  const choose = (role) => {
    setRole(role);
    navigate(role === 'student' ? '/student' : '/coordinator', { replace: true });
  };

  return (
    <Center mih="100vh" p="md">
      <Paper withBorder shadow="sm" p="xl" radius="md" w="100%" maw={420}>
        <Stack>
          <Title order={2} ta="center">EquiMatch</Title>
          <Text ta="center" c="dimmed">
            Erasmus course equivalence for OSTİM Technical University. Choose how you want to try the demo.
          </Text>
          <Button size="md" onClick={() => choose('student')}>
            Continue as Student
          </Button>
          <Button size="md" variant="outline" onClick={() => choose('coordinator')}>
            Continue as Coordinator
          </Button>
        </Stack>
      </Paper>
    </Center>
  );
}
