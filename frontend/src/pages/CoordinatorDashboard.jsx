import { Button, Container, Group, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export default function CoordinatorDashboard() {
  return (
    <Container size="md">
      <Title order={2} mb="xs">Coordinator dashboard</Title>
      <Text c="dimmed" mb="lg">Review student requests and keep the equivalence archive up to date.</Text>
      <Group>
        <Button component={Link} to="/coordinator/requests">Pending requests</Button>
        <Button component={Link} to="/coordinator/records/new" variant="light">Add a past record</Button>
        <Button component={Link} to="/archive" variant="default">Search the archive</Button>
      </Group>
    </Container>
  );
}
