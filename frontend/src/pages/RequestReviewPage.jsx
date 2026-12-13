// EDU-72: review screen for coordinators (story EDU-27).
// Wireframe: EDU-39, screen 2. Acceptance criteria (EDU-27):
// - approve or reject each course pair separately
// - a rejection needs a comment for the student
// - decisions can only be saved when every pair is decided
// - decided pairs are added to the archive (EDU-73)
import { useEffect, useState } from 'react';
import { Alert, Anchor, Badge, Button, Container, Group, List, Loader, SegmentedControl, Table, Text, Textarea, Title } from '@mantine/core';
import { Link, useNavigate, useParams } from 'react-router';
import { decideRequest, getRequest } from '../api/requests.js';
import { STATUS, decisionProblems, ectsDiffers } from '../utils/requestRules.js';

const OPTIONS = [
  { value: 'approved', label: 'Approve' },
  { value: 'rejected', label: 'Reject' },
];

export default function RequestReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [items, setItems] = useState([]);
  const [comment, setComment] = useState('');
  const [problems, setProblems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getRequest(id)
      .then((r) => {
        setRequest(r);
        setItems(r.items);
        setComment(r.coordinatorComment || '');
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const decide = (itemId, decision) => {
    setItems((list) => list.map((i) => (i.id === itemId ? { ...i, decision } : i)));
    setProblems([]);
  };

  const save = async () => {
    const found = decisionProblems(items, comment);
    setProblems(found);
    if (found.length) return;
    setSaving(true);
    setError(null);
    try {
      await decideRequest(request.id, items, comment);
      navigate('/coordinator/requests', { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (error && !request) return <Alert color="red" title="Could not open the request">{error}</Alert>;
  if (!request) return <Loader />;

  const readOnly = request.status !== STATUS.submitted;
  const decidedCount = items.filter((i) => i.decision).length;

  return (
    <Container size="lg">
      <Anchor component={Link} to="/coordinator/requests" size="sm">← Back to pending requests</Anchor>
      <Group justify="space-between" align="flex-end" mt="xs" mb="md">
        <div>
          <Title order={2} mb={4}>Request review</Title>
          <Text c="dimmed">
            {request.studentName} · {request.studentNo} · submitted {new Date(request.submittedAt).toLocaleDateString()}
          </Text>
        </div>
        <Text size="sm" c="dimmed" aria-live="polite">{decidedCount} of {items.length} pairs decided</Text>
      </Group>

      {readOnly && <Alert color="blue" mb="md">This request was already decided.</Alert>}
      {error && <Alert color="red" mb="md" title="Could not save">{error}</Alert>}

      <Table.ScrollContainer minWidth={900} mb="md">
        <Table verticalSpacing="sm" striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Partner course</Table.Th>
              <Table.Th>OSTİM course</Table.Th>
              <Table.Th>Archive / ECTS</Table.Th>
              <Table.Th>Decision</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((item) => (
              <Table.Tr key={item.id}>
                <Table.Td>
                  <Text size="sm">{item.hostCourseCode} – {item.hostCourseName}</Text>
                  <Text size="xs" c="dimmed">{item.university} · {item.hostEcts} ECTS</Text>
                </Table.Td>
                <Table.Td>
                  <Text size="sm">{item.ostimCourse ? `${item.ostimCourse.code} – ${item.ostimCourse.name}` : '–'}</Text>
                  <Text size="xs" c="dimmed">{item.ostimCourse?.ects} ECTS</Text>
                </Table.Td>
                <Table.Td>
                  <Group gap={4}>
                    {item.source === 'archive' ? (
                      <Badge variant="outline" color={item.archiveDecision === 'rejected' ? 'red' : 'green'}>
                        {item.archiveDecision === 'rejected' ? 'Rejected before' : 'Approved before'}
                      </Badge>
                    ) : (
                      <Badge variant="outline" color="gray">No archive record</Badge>
                    )}
                    {ectsDiffers(item) && <Badge variant="light" color="orange">ECTS differs</Badge>}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <SegmentedControl size="xs" data={OPTIONS} value={item.decision ?? ''} disabled={readOnly}
                    onChange={(value) => decide(item.id, value)}
                    aria-label={`Decision for ${item.hostCourseCode}`} />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <Textarea label="Comment to the student" description="Required when you reject a pair" autosize minRows={2}
        value={comment} disabled={readOnly} onChange={(e) => { setComment(e.currentTarget.value); setProblems([]); }} mb="md" />

      {problems.length > 0 && (
        <Alert color="red" mb="md" title="Not ready to save">
          <List size="sm">{problems.map((p) => <List.Item key={p}>{p}</List.Item>)}</List>
        </Alert>
      )}

      {!readOnly && (
        <Group>
          <Button onClick={save} loading={saving}>Save decisions</Button>
          <Text size="sm" c="dimmed">Decided pairs are added to the archive.</Text>
        </Group>
      )}
    </Container>
  );
}
