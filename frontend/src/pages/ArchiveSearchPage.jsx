// EDU-49: archive search page with filters and result list (story EDU-14).
// Acceptance criteria (EDU-14):
// - filters: partner university, department, decision (approved or rejected)
// - partial course names and codes match ("data min" finds "Data Mining")
// - an empty result says "No past equivalence found" and links to the AI suggestion page
import { useEffect, useState } from 'react';
import { Alert, Anchor, Badge, Button, Container, Grid, Group, Loader, Select, Table, Text, TextInput, Title } from '@mantine/core';
import { Link, useSearchParams } from 'react-router';
import { getDepartments, getUniversities, searchEquivalences } from '../api/equivalences.js';
import { useRole } from '../auth/RoleContext.jsx';
import { getMyRequest, saveMyDraft } from '../api/requests.js';
import { addPair, hasPair, isEditable } from '../utils/requestRules.js';
import { EMPTY_FILTERS, filtersFromParams, filtersToParams } from '../utils/search.js';

const DECISIONS = [
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const DECISION_LABEL = { approved: 'Approved', rejected: 'Rejected' };

export default function ArchiveSearchPage() {
  const { role } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const [universities, setUniversities] = useState([]);
  const [departments, setDepartments] = useState([]);
  // Form state; the URL holds the last submitted search
  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [results, setResults] = useState(null); // null = not searched yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // EDU-70: students can add a result straight to their request
  const [myRequest, setMyRequest] = useState(null);
  const [added, setAdded] = useState(null);

  useEffect(() => {
    getUniversities().then(setUniversities).catch((e) => setError(e.message));
    getDepartments().then(setDepartments).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (role === 'student') getMyRequest().then(setMyRequest).catch((e) => setError(e.message));
  }, [role]);

  const toPair = (r) => ({
    universityId: r.universityId,
    university: r.university,
    department: r.department,
    hostCourseCode: r.hostCourseCode,
    hostCourseName: r.hostCourseName,
    hostEcts: r.hostEcts,
    ostimCourseId: r.ostimCourseId,
    ostimCourse: r.ostimCourse && { code: r.ostimCourse.code, name: r.ostimCourse.name, ects: r.ostimCourse.ects },
    source: 'archive',
    archiveDecision: r.decision,
  });

  const addToRequest = async (r) => {
    const { items, added: wasAdded } = addPair(myRequest.items, toPair(r));
    if (!wasAdded) return;
    try {
      const saved = await saveMyDraft({ ...myRequest, items });
      setMyRequest(saved);
      setAdded(`${r.hostCourseCode} → ${r.ostimCourse?.code ?? ''}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const canAdd = role === 'student' && myRequest && isEditable(myRequest);

  // Run the search whenever the URL changes (page open, Search, Clear, back button)
  const queryString = searchParams.toString();
  useEffect(() => {
    const active = filtersFromParams(new URLSearchParams(queryString));
    setFilters(active);
    let cancelled = false;
    setLoading(true);
    setError(null);
    searchEquivalences(active)
      .then((data) => !cancelled && setResults(data))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [queryString]);

  const submit = (event) => {
    event.preventDefault();
    setSearchParams(filtersToParams(filters));
  };

  const clear = () => {
    setFilters(EMPTY_FILTERS);
    setSearchParams(new URLSearchParams());
  };

  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));
  const hasFilters = queryString !== '';

  return (
    <Container size="lg">
      <Title order={2} mb={4}>Search past equivalences</Title>
      <Text c="dimmed" mb="md">
        See which partner university courses were accepted or rejected for OSTİM courses in earlier years.
      </Text>

      <form onSubmit={submit} role="search">
        <Grid align="flex-end" mb="md">
          <Grid.Col span={{ base: 12, md: 3 }}>
            <TextInput
              label="Course name or code"
              placeholder='e.g. "data min" or "SENG 301"'
              value={filters.q}
              onChange={(e) => set('q')(e.currentTarget.value)}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
            <Select
              label="Partner university"
              placeholder="Any"
              clearable
              searchable
              data={universities.map((u) => ({ value: String(u.id), label: u.name }))}
              value={filters.universityId}
              onChange={set('universityId')}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 'auto' }}>
            <Select label="Department" placeholder="Any" clearable data={departments} value={filters.department} onChange={set('department')} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 'auto' }}>
            <Select label="Decision" placeholder="Any" clearable data={DECISIONS} value={filters.decision} onChange={set('decision')} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 'content' }}>
            <Group gap="xs" wrap="nowrap">
              <Button type="submit" loading={loading}>Search</Button>
              <Button variant="default" onClick={clear} disabled={!hasFilters && !filters.q}>Clear</Button>
            </Group>
          </Grid.Col>
        </Grid>
      </form>

      {error && <Alert color="red" mb="md" title="Search failed">{error}</Alert>}

      {added && (
        <Alert color="green" mb="md" withCloseButton onClose={() => setAdded(null)}>
          Added {added} to your request. <Anchor component={Link} to="/student/request">Open my request</Anchor>
        </Alert>
      )}
      {role === 'student' && myRequest && !isEditable(myRequest) && (
        <Alert color="blue" mb="md">
          Your request has already been sent, so results cannot be added to it.{' '}
          <Anchor component={Link} to="/student/request">See its status</Anchor>
        </Alert>
      )}

      {loading && results === null && <Loader />}

      {results && results.length === 0 && (
        <Alert color="yellow" title="No past equivalence found">
          {role === 'student' ? (
            <Text size="sm">
              No one has had a matching course decided before.{' '}
              <Anchor component={Link} to="/student/ai">Try the AI suggestion page</Anchor> to find similar OSTİM courses.
            </Text>
          ) : (
            <Text size="sm">
              No record matches these filters. Students are sent to the AI suggestion page from here.{' '}
              <Anchor component={Link} to="/coordinator/records/new">Add a past record</Anchor>
            </Text>
          )}
        </Alert>
      )}

      {results && results.length > 0 && (
        <>
          <Text size="sm" c="dimmed" mb="xs" aria-live="polite">
            {results.length} {results.length === 1 ? 'record' : 'records'} found
          </Text>
          <Table.ScrollContainer minWidth={900}>
            <Table striped highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Partner university</Table.Th>
                  <Table.Th>Department</Table.Th>
                  <Table.Th>Host course</Table.Th>
                  <Table.Th>ECTS</Table.Th>
                  <Table.Th>OSTİM course</Table.Th>
                  <Table.Th>ECTS</Table.Th>
                  <Table.Th>Decision</Table.Th>
                  <Table.Th>Year</Table.Th>
                  {canAdd && <Table.Th />}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {results.map((r) => (
                  <Table.Tr key={r.id}>
                    <Table.Td>{r.university}</Table.Td>
                    <Table.Td>{r.department}</Table.Td>
                    <Table.Td>
                      <Text size="sm">{r.hostCourseCode} – {r.hostCourseName}</Text>
                      {r.note && <Text size="xs" c="dimmed">Note: {r.note}</Text>}
                    </Table.Td>
                    <Table.Td>{r.hostEcts}</Table.Td>
                    <Table.Td>{r.ostimCourse ? `${r.ostimCourse.code} – ${r.ostimCourse.name}` : '–'}</Table.Td>
                    <Table.Td>{r.ostimCourse?.ects ?? '–'}</Table.Td>
                    <Table.Td style={{ whiteSpace: 'nowrap' }}>
                      <Badge color={r.decision === 'approved' ? 'green' : 'red'} variant="light">
                        {DECISION_LABEL[r.decision] ?? r.decision}
                      </Badge>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: 'nowrap' }}>{r.academicYear}</Table.Td>
                    {canAdd && (
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        {hasPair(myRequest.items, toPair(r)) ? (
                          <Text size="xs" c="dimmed">In my request</Text>
                        ) : (
                          <Button size="compact-sm" variant="light" onClick={() => addToRequest(r)}
                            aria-label={`Add ${r.hostCourseCode} to my request`}>
                            Add to my request
                          </Button>
                        )}
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </>
      )}
    </Container>
  );
}
