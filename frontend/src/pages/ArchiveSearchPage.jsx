// EDU-49: archive search page with filters and result list (story EDU-14).
import { useEffect, useState } from 'react';
import { Alert, Anchor, Badge, Button, Container, Grid, Loader, Select, Table, Text, TextInput, Title } from '@mantine/core';
import { Link } from 'react-router';
import { getDepartments, getUniversities, searchEquivalences } from '../api/equivalences.js';
import { useRole } from '../auth/RoleContext.jsx';

const DECISIONS = [
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export default function ArchiveSearchPage() {
  const { role } = useRole();
  const [universities, setUniversities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({ q: '', universityId: null, department: null, decision: null });
  const [results, setResults] = useState(null); // null = not searched yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getUniversities().then(setUniversities).catch((e) => setError(e.message));
    getDepartments().then(setDepartments).catch((e) => setError(e.message));
  }, []);

  const runSearch = async (event) => {
    event?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResults(await searchEquivalences(filters));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Show all records when the page opens
  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));

  return (
    <Container size="lg">
      <Title order={2} mb="md">Search past equivalences</Title>

      <form onSubmit={runSearch}>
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
              data={universities.map((u) => ({ value: String(u.id), label: u.name }))}
              value={filters.universityId}
              onChange={set('universityId')}
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Select label="Department" placeholder="Any" clearable data={departments} value={filters.department} onChange={set('department')} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Select label="Decision" placeholder="Any" clearable data={DECISIONS} value={filters.decision} onChange={set('decision')} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
            <Button type="submit" fullWidth loading={loading}>Search</Button>
          </Grid.Col>
        </Grid>
      </form>

      {error && <Alert color="red" mb="md" title="Search failed">{error}</Alert>}

      {loading && results === null && <Loader />}

      {results && results.length === 0 && (
        <Alert color="yellow" title="No past equivalence found">
          {role === 'student' ? (
            <Text size="sm">
              Nobody has had this course approved before. <Anchor component={Link} to="/student/ai">Try the AI suggestion page</Anchor> to find similar OSTİM courses.
            </Text>
          ) : (
            <Text size="sm">No record matches these filters.</Text>
          )}
        </Alert>
      )}

      {results && results.length > 0 && (
        <Table.ScrollContainer minWidth={800}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Partner university</Table.Th>
                <Table.Th>Host course</Table.Th>
                <Table.Th>ECTS</Table.Th>
                <Table.Th>OSTİM course</Table.Th>
                <Table.Th>ECTS</Table.Th>
                <Table.Th>Decision</Table.Th>
                <Table.Th>Year</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {results.map((r) => (
                <Table.Tr key={r.id}>
                  <Table.Td>{r.university}</Table.Td>
                  <Table.Td>{r.hostCourseCode} – {r.hostCourseName}</Table.Td>
                  <Table.Td>{r.hostEcts}</Table.Td>
                  <Table.Td>{r.ostimCourse ? `${r.ostimCourse.code} – ${r.ostimCourse.name}` : '–'}</Table.Td>
                  <Table.Td>{r.ostimCourse?.ects ?? '–'}</Table.Td>
                  <Table.Td>
                    <Badge color={r.decision === 'approved' ? 'green' : 'red'} variant="light">{r.decision}</Badge>
                  </Table.Td>
                  <Table.Td>{r.academicYear}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Container>
  );
}
