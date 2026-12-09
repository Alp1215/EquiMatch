import { Button, Container, Group, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export default function StudentDashboard() {
  return (
    <Container size="md">
      <Title order={2} mb="xs">Student dashboard</Title>
      <Text c="dimmed" mb="lg">Search past decisions, get AI suggestions and build your request.</Text>
      <Group>
        <Button component={Link} to="/archive">Search the archive</Button>
        <Button component={Link} to="/student/ai" variant="light">Get AI suggestions</Button>
        <Button component={Link} to="/student/request" variant="default">My request</Button>
      </Group>
    </Container>
  );
}
