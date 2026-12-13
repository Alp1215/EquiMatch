// EDU-72: pending requests list for coordinators (story EDU-27).
// Wireframe: EDU-39, screen 1. Oldest request first.
import { useEffect, useState } from 'react';
import { Alert, Button, Container, Loader, Table, Text, Title } from '@mantine/core';
import { Link } from 'react-router';
import { getPendingRequests } from '../api/requests.js';

export default function PendingRequestsPage() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getPendingRequests().then(setRequests).catch((e) => setError(e.message));
  }, []);

  return (
    <Container size="lg">
      <Title order={2} mb={4}>Pending requests</Title>
      <Text c="dimmed" mb="md">Student equivalence requests waiting for a decision, oldest first.</Text>

      {error && <Alert color="red" title="Could not load requests">{error}</Alert>}
      {!error && requests === null && <Loader />}
      {requests && requests.length === 0 && <Alert color="gray">No pending requests.</Alert>}

      {requests && requests.length > 0 && (
        <Table.ScrollContainer minWidth={700}>
          <Table striped highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Student</Table.Th>
                <Table.Th>Partner universities</Table.Th>
                <Table.Th>Course pairs</Table.Th>
                <Table.Th>Submitted</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {requests.map((r) => (
                <Table.Tr key={r.id}>
                  <Table.Td>
                    <Text size="sm">{r.studentName}</Text>
                    <Text size="xs" c="dimmed">{r.studentNo}</Text>
                  </Table.Td>
                  <Table.Td>{[...new Set(r.items.map((i) => i.university))].join(', ')}</Table.Td>
                  <Table.Td>{r.items.length}</Table.Td>
                  <Table.Td>{new Date(r.submittedAt).toLocaleDateString()}</Table.Td>
                  <Table.Td>
                    <Button component={Link} to={`/coordinator/requests/${r.id}`} size="compact-sm">Review</Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Container>
  );
}
