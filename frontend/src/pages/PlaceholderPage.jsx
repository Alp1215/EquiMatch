// Empty page so routing works before teammates add their screens.
import { Container, Text, Title } from '@mantine/core';

export default function PlaceholderPage({ title, issue }) {
  return (
    <Container size="md">
      <Title order={2}>{title}</Title>
      <Text c="dimmed">This page is built in {issue}.</Text>
    </Container>
  );
}
