// EDU-64: AI suggestion results page (story EDU-21).
// The student enters a partner university course; the page shows the 3 most similar
// OSTİM courses with a similarity score and a side-by-side comparison (PO decision in EDU-38:
// this screen also serves as the course comparison screen).
// Suggestions are advisory only; the coordinator makes the final decision.
import { useEffect, useState } from 'react';
import {
  Alert, Anchor, Badge, Button, Card, Container, Grid, Group, NumberInput, Paper, Progress,
  Select, Spoiler, Stack, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { Link } from 'react-router';
import { useForm } from '@mantine/form';
import { getAiSuggestions } from '../api/ai.js';
import { getUniversities } from '../api/equivalences.js';
import { getMyRequest, saveMyDraft } from '../api/requests.js';
import { useRole } from '../auth/RoleContext.jsx';
import { addPair, aiPairProblems, hasPair, isEditable, pairFromAiSuggestion } from '../utils/requestRules.js';

// Thresholds calibrated with the real partner course data (EDU-56): correct matches
// scored 0.20–0.26, unrelated courses stayed below 0.06.
// Below LOW_SIMILARITY a suggestion is shown as "low similarity" (review note on EDU-62).
const LOW_SIMILARITY = 0.1;
const STRONG_MATCH = 0.2;

function similarityLabel(score) {
  if (score < LOW_SIMILARITY) return { label: 'Low similarity', color: 'gray' };
  if (score >= STRONG_MATCH) return { label: 'Strong match', color: 'green' };
  return { label: 'Possible match', color: 'blue' };
}

function SuggestionCard({ rank, suggestion, hostCourse, addState, onAdd }) {
  const { ostimCourse, similarity } = suggestion;
  const percent = Math.round(similarity * 100);
  const { label, color } = similarityLabel(similarity);
  const low = similarity < LOW_SIMILARITY;
  const ectsDiff =
    hostCourse.hostEcts && ostimCourse.ects != null ? Number(hostCourse.hostEcts) - Number(ostimCourse.ects) : null;

  return (
    <Card withBorder radius="md" padding="lg" opacity={low ? 0.6 : 1}>
      <Group justify="space-between" mb="xs" wrap="nowrap">
        <Text fw={600}>
          {rank}. {ostimCourse.code} – {ostimCourse.name}
        </Text>
        <Badge color={color} variant="light">{label}</Badge>
      </Group>

      <Group gap="xs" mb="md" wrap="nowrap">
        <Progress value={percent} color={color} style={{ flex: 1 }} aria-label={`Similarity ${percent}%`} />
        <Text size="sm" fw={600} w={48} ta="right">{percent}%</Text>
      </Group>

      <Grid>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Text size="xs" c="dimmed" tt="uppercase">Partner course</Text>
          <Text size="sm" fw={500}>{hostCourse.hostCourseName}</Text>
          {hostCourse.hostEcts ? <Text size="sm">{hostCourse.hostEcts} ECTS</Text> : null}
          <Spoiler maxHeight={60} showLabel="Show more" hideLabel="Show less">
            <Text size="sm" c="dimmed">{hostCourse.description}</Text>
          </Spoiler>
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Text size="xs" c="dimmed" tt="uppercase">OSTİM course</Text>
          <Text size="sm" fw={500}>{ostimCourse.name}</Text>
          {ostimCourse.ects != null ? <Text size="sm">{ostimCourse.ects} ECTS</Text> : null}
          {ostimCourse.description ? (
            <Spoiler maxHeight={60} showLabel="Show more" hideLabel="Show less">
              <Text size="sm" c="dimmed">{ostimCourse.description}</Text>
            </Spoiler>
          ) : null}
        </Grid.Col>
      </Grid>

      {ectsDiff !== null && ectsDiff !== 0 ? (
        <Text size="sm" c="orange" mt="sm">
          ECTS difference: {ectsDiff > 0 ? '+' : ''}{ectsDiff} (partner vs OSTİM)
        </Text>
      ) : null}

      {/* EDU-70: add this suggestion to the student's request */}
      {addState && (
        <Group justify="flex-end" mt="sm">
          {addState.inRequest ? (
            <Text size="sm" c="dimmed">In my request</Text>
          ) : addState.missing.length > 0 ? (
            <Text size="sm" c="dimmed">To add this pair, also fill in: {addState.missing.join(', ')}.</Text>
          ) : (
            <Button size="compact-sm" variant="light" onClick={onAdd}
              aria-label={`Add ${ostimCourse.code} to my request`}>
              Add to my request
            </Button>
          )}
        </Group>
      )}
    </Card>
  );
}

export default function AiSuggestionsPage() {
  const [result, setResult] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // EDU-70: students can add a suggestion straight to their request
  const { role } = useRole();
  const [universities, setUniversities] = useState([]);
  const [myRequest, setMyRequest] = useState(null);
  const [added, setAdded] = useState(null);

  useEffect(() => {
    if (role !== 'student') return;
    getUniversities().then(setUniversities).catch((e) => setError(e.message));
    getMyRequest().then(setMyRequest).catch((e) => setError(e.message));
  }, [role]);

  const canAdd = role === 'student' && myRequest && isEditable(myRequest);

  const addSuggestion = async (suggestion) => {
    const university = universities.find((u) => String(u.id) === String(submitted.universityId));
    const pair = pairFromAiSuggestion(submitted, suggestion, university?.name);
    const { items, added: wasAdded } = addPair(myRequest.items, pair);
    if (!wasAdded) return;
    try {
      const saved = await saveMyDraft({ ...myRequest, items });
      setMyRequest(saved);
      setAdded(`${pair.hostCourseCode} → ${pair.ostimCourse.code}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const addStateFor = (suggestion) => {
    if (!canAdd || !submitted) return null;
    const missing = aiPairProblems(submitted);
    const inRequest = missing.length === 0 && hasPair(myRequest.items, pairFromAiSuggestion(submitted, suggestion));
    return { missing, inRequest };
  };

  const form = useForm({
    mode: 'controlled',
    initialValues: { universityId: null, hostCourseCode: '', hostCourseName: '', hostEcts: '', description: '', learningOutcomes: '' },
    validate: {
      hostCourseName: (v) => (v.trim() ? null : 'Course name is required'),
      description: (v) => (v.trim() ? null : 'Paste the course description from the partner university'),
    },
  });

  const submit = async (values) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAiSuggestions(values);
      setResult(data);
      setSubmitted(values);
    } catch (e) {
      setError(e.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container size="md">
      <Title order={2} mb="xs">AI course suggestions</Title>
      <Text c="dimmed" mb="md">
        Enter a course from your partner university. EquiMatch suggests the three most similar OSTİM courses.
      </Text>

      <Alert color="blue" variant="light" mb="md">
        These are suggestions only. The Erasmus coordinator makes the final approval or rejection.
      </Alert>

      <Paper withBorder p="lg" radius="md" mb="lg">
        <form onSubmit={form.onSubmit(submit)}>
          <Stack>
            {role === 'student' && (
              <Grid>
                <Grid.Col span={{ base: 12, sm: 8 }}>
                  <Select label="Partner university" searchable clearable
                    description="Needed only to add a suggestion to your request"
                    data={universities.map((u) => ({ value: String(u.id), label: u.name }))}
                    {...form.getInputProps('universityId')} />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 4 }}>
                  <TextInput label="Course code" placeholder="e.g. E018" {...form.getInputProps('hostCourseCode')} />
                </Grid.Col>
              </Grid>
            )}
            <Grid>
              <Grid.Col span={{ base: 12, sm: 8 }}>
                <TextInput withAsterisk label="Partner course name" placeholder="e.g. Software Quality Assurance" {...form.getInputProps('hostCourseName')} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput label="ECTS" allowNegative={false} step={0.5} decimalScale={1} {...form.getInputProps('hostEcts')} />
              </Grid.Col>
            </Grid>
            <Textarea withAsterisk label="Course description" autosize minRows={3} {...form.getInputProps('description')} />
            <Textarea label="Learning outcomes (optional)" autosize minRows={2} {...form.getInputProps('learningOutcomes')} />
            <Group>
              <Button type="submit" loading={loading}>Get suggestions</Button>
            </Group>
          </Stack>
        </form>
      </Paper>

      {error && <Alert color="red" title="Could not get suggestions" mb="md">{error}</Alert>}

      {role === 'student' && myRequest && !isEditable(myRequest) && (
        <Alert color="blue" variant="light" mb="md">
          Your request has already been sent, so suggestions cannot be added to it.{' '}
          <Anchor component={Link} to="/student/request">See its status</Anchor>
        </Alert>
      )}

      {added && (
        <Alert color="green" variant="light" mb="md" withCloseButton onClose={() => setAdded(null)}>
          Added {added} to your request.{' '}
          <Anchor component={Link} to="/student/request">Open my request</Anchor>
        </Alert>
      )}

      {result && !result.enoughInfo && (
        <Alert color="yellow" title="Not enough information">
          {result.message && result.message !== 'Not enough information'
            ? `${result.message}. Please try again later or contact your coordinator.`
            : 'The description is too short to compare. Add the full course description or learning outcomes and try again.'}
        </Alert>
      )}

      {result && result.enoughInfo && (
        <Stack>
          <Group justify="space-between">
            <Title order={4}>Most similar OSTİM courses</Title>
            {result.demo && <Badge color="gray" variant="outline">Demo data</Badge>}
          </Group>
          {result.suggestions.length > 0 && result.suggestions[0].similarity < LOW_SIMILARITY && (
            // EDU-21 acceptance criterion (PO decision): best score below 10% → low confidence
            <Alert color="orange" variant="light" title="Low confidence – ask your coordinator">
              None of the OSTİM courses is clearly similar to this course. Please discuss the equivalence with your Erasmus coordinator.
            </Alert>
          )}
          {result.suggestions.length === 0 ? (
            <Text c="dimmed">No OSTİM courses are available to compare yet.</Text>
          ) : (
            result.suggestions.map((s, i) => (
              <SuggestionCard key={s.ostimCourse.id} rank={i + 1} suggestion={s} hostCourse={submitted}
                addState={addStateFor(s)} onAdd={() => addSuggestion(s)} />
            ))
          )}
        </Stack>
      )}
    </Container>
  );
}
