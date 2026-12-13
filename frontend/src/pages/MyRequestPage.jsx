// EDU-69: request form with add and remove course pairs (story EDU-26).
// Acceptance criteria (EDU-26):
// - the student builds a list of course pairs (from the archive or typed in)
// - the same pair cannot be added twice; pairs can be removed before sending
// - the request needs the student's name, number and at least one pair
// - after sending, the request is locked and shows "Waiting for review"
import { useEffect, useState } from 'react';
import { Alert, Anchor, Badge, Button, Container, Grid, Group, List, Loader, NumberInput, Paper, Select, Table, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { Link } from 'react-router';
import { getOstimCourses, getUniversities } from '../api/equivalences.js';
import { getMyRequest, saveMyDraft, startNewRequest, submitMyRequest } from '../api/requests.js';
import { positiveEcts, required } from '../utils/recordValidation.js';
import { STATUS, STATUS_LABEL, addPair, ectsDiffers, isEditable, removePair, submitProblems } from '../utils/requestRules.js';

const DECISION_BADGE = {
  approved: { color: 'green', label: 'Approved' },
  rejected: { color: 'red', label: 'Rejected' },
};

export default function MyRequestPage() {
  const [request, setRequest] = useState(null);
  const [universities, setUniversities] = useState([]);
  const [ostimCourses, setOstimCourses] = useState([]);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [problems, setProblems] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([getMyRequest(), getUniversities(), getOstimCourses()])
      .then(([r, u, c]) => {
        setRequest(r);
        setUniversities(u);
        setOstimCourses(c);
      })
      .catch((e) => setError(e.message));
  }, []);

  const pairForm = useForm({
    mode: 'controlled',
    initialValues: { universityId: null, hostCourseCode: '', hostCourseName: '', hostEcts: '', ostimCourseId: null },
    validate: {
      universityId: required('Partner university'),
      hostCourseCode: required('Host course code'),
      hostCourseName: required('Host course name'),
      hostEcts: positiveEcts,
      ostimCourseId: required('OSTİM course'),
    },
    validateInputOnBlur: true,
  });

  // Every change to a draft is saved, so it survives a reload or role switch.
  const update = async (changes) => {
    const next = { ...request, ...changes };
    setRequest(next);
    setProblems([]);
    try {
      const saved = await saveMyDraft(next);
      setRequest((current) => ({ ...current, id: saved.id }));
    } catch (e) {
      setError(e.message);
    }
  };

  const addTypedPair = (values) => {
    const course = ostimCourses.find((c) => String(c.id) === String(values.ostimCourseId));
    const university = universities.find((u) => String(u.id) === String(values.universityId));
    const { items, added } = addPair(request.items, {
      universityId: Number(values.universityId),
      university: university?.name,
      hostCourseCode: values.hostCourseCode.trim().toUpperCase(),
      hostCourseName: values.hostCourseName.trim(),
      hostEcts: Number(values.hostEcts),
      ostimCourseId: Number(values.ostimCourseId),
      ostimCourse: course && { code: course.code, name: course.name, ects: course.ects },
      source: 'manual',
    });
    if (!added) {
      setNotice('This course pair is already in your request.');
      return;
    }
    setNotice(null);
    update({ items });
    pairForm.reset();
  };

  const send = async () => {
    const found = submitProblems(request);
    setProblems(found);
    if (found.length) return;
    setSending(true);
    setError(null);
    try {
      setRequest(await submitMyRequest(request));
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  if (error && !request) return <Alert color="red" title="Could not load your request">{error}</Alert>;
  if (!request) return <Loader />;

  const editable = isEditable(request);

  return (
    <Container size="lg">
      <Group justify="space-between" align="flex-end" mb="md">
        <div>
          <Title order={2} mb={4}>My equivalence request</Title>
          <Text c="dimmed">
            Collect the partner courses you want counted and send them to the Erasmus coordinator.{' '}
            Add pairs from the <Anchor component={Link} to="/archive">archive search</Anchor> or type one in below.
          </Text>
        </div>
        <Badge size="lg" variant="light" color={editable ? 'gray' : request.status === STATUS.decided ? 'green' : 'blue'}>
          {STATUS_LABEL[request.status]}
        </Badge>
      </Group>

      {error && <Alert color="red" mb="md" title="Something went wrong">{error}</Alert>}
      {notice && <Alert color="yellow" mb="md" withCloseButton onClose={() => setNotice(null)}>{notice}</Alert>}

      <Grid mb="md">
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput label="Your name" required disabled={!editable} value={request.studentName}
            onChange={(e) => update({ studentName: e.currentTarget.value })} />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput label="Student number" required disabled={!editable} value={request.studentNo}
            onChange={(e) => update({ studentNo: e.currentTarget.value })} />
        </Grid.Col>
      </Grid>

      <Title order={4} mb="xs">Course pairs ({request.items.length})</Title>
      {request.items.length === 0 ? (
        <Text c="dimmed" mb="md">No course pairs yet.</Text>
      ) : (
        <Table.ScrollContainer minWidth={800} mb="md">
          <Table verticalSpacing="sm" striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Partner course</Table.Th>
                <Table.Th>OSTİM course</Table.Th>
                <Table.Th>From</Table.Th>
                <Table.Th>{editable ? '' : 'Decision'}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {request.items.map((item) => (
                <Table.Tr key={item.id}>
                  <Table.Td>
                    <Text size="sm">{item.hostCourseCode} – {item.hostCourseName}</Text>
                    <Text size="xs" c="dimmed">{item.university} · {item.hostEcts} ECTS</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{item.ostimCourse ? `${item.ostimCourse.code} – ${item.ostimCourse.name}` : '–'}</Text>
                    <Text size="xs" c={ectsDiffers(item) ? 'orange.8' : 'dimmed'}>
                      {item.ostimCourse?.ects} ECTS{ectsDiffers(item) ? ' · ECTS differs' : ''}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">{item.source === 'archive' ? `Archive (${item.archiveDecision ?? 'past record'})` : 'Typed in'}</Text>
                  </Table.Td>
                  <Table.Td>
                    {editable ? (
                      <Button size="compact-sm" variant="subtle" color="red"
                        onClick={() => update({ items: removePair(request.items, item.id) })}
                        aria-label={`Remove ${item.hostCourseCode}`}>
                        Remove
                      </Button>
                    ) : item.decision ? (
                      <Badge color={DECISION_BADGE[item.decision].color} variant="light">{DECISION_BADGE[item.decision].label}</Badge>
                    ) : (
                      <Text size="xs" c="dimmed">Pending</Text>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      {editable && (
        <Paper withBorder p="md" mb="md">
          <Title order={5} mb="sm">Add a course pair</Title>
          <form onSubmit={pairForm.onSubmit(addTypedPair)}>
            <Grid align="flex-start">
              <Grid.Col span={{ base: 12, md: 4 }}>
                <Select label="Partner university" required searchable
                  data={universities.map((u) => ({ value: String(u.id), label: u.name }))}
                  {...pairForm.getInputProps('universityId')} />
              </Grid.Col>
              <Grid.Col span={{ base: 6, md: 2 }}>
                <TextInput label="Host course code" required {...pairForm.getInputProps('hostCourseCode')} />
              </Grid.Col>
              <Grid.Col span={{ base: 6, md: 4 }}>
                <TextInput label="Host course name" required {...pairForm.getInputProps('hostCourseName')} />
              </Grid.Col>
              <Grid.Col span={{ base: 6, md: 2 }}>
                <NumberInput label="Host ECTS" required min={1} max={30} {...pairForm.getInputProps('hostEcts')} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Select label="OSTİM course" required searchable
                  data={ostimCourses.map((c) => ({ value: String(c.id), label: `${c.code} – ${c.name} (${c.ects} ECTS)` }))}
                  {...pairForm.getInputProps('ostimCourseId')} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, md: 'content' }} style={{ alignSelf: 'flex-end' }}>
                <Button type="submit" variant="light">Add pair</Button>
              </Grid.Col>
            </Grid>
          </form>
        </Paper>
      )}

      {problems.length > 0 && (
        <Alert color="red" mb="md" title="Your request is not ready to send">
          <List size="sm">{problems.map((p) => <List.Item key={p}>{p}</List.Item>)}</List>
        </Alert>
      )}

      {editable && (
        <Group>
          <Button onClick={send} loading={sending}>Send for review</Button>
          <Text size="sm" c="dimmed">After sending you can no longer change the list.</Text>
        </Group>
      )}

      {request.status === STATUS.submitted && (
        <Alert color="blue" title="Waiting for review">
          Sent on {new Date(request.submittedAt).toLocaleDateString()}. The coordinator will approve or reject each pair.
        </Alert>
      )}

      {request.status === STATUS.decided && (
        <Alert color="green" title="The coordinator has decided">
          {request.coordinatorComment && <Text size="sm" mb="xs">Comment: {request.coordinatorComment}</Text>}
          <Button size="compact-sm" variant="light" onClick={() => setRequest(startNewRequest())}>Start a new request</Button>
        </Alert>
      )}
    </Container>
  );
}
