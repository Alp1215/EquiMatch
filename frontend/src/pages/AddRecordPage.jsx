// EDU-66: "Add record" form for coordinators (story EDU-25, stretch).
// Acceptance criteria (EDU-25):
// - all fields are required except the coordinator note
// - ECTS must be a positive number
// - a saved record appears in the archive search immediately
import { useEffect, useState } from 'react';
import { Alert, Anchor, Button, Container, Grid, Group, NumberInput, Paper, Select, Text, Textarea, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { Link } from 'react-router';
import { createEquivalence, getDepartments, getOstimCourses, getUniversities } from '../api/equivalences.js';
import { recordValidators, toRecordPayload } from '../utils/recordValidation.js';

export default function AddRecordPage() {
  const [universities, setUniversities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [ostimCourses, setOstimCourses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getUniversities(), getDepartments(), getOstimCourses()])
      .then(([u, d, c]) => {
        setUniversities(u);
        setDepartments(d);
        setOstimCourses(c);
      })
      .catch((e) => setError(e.message));
  }, []);

  const form = useForm({
    mode: 'controlled',
    initialValues: {
      universityId: null,
      department: null,
      hostCourseCode: '',
      hostCourseName: '',
      hostEcts: '',
      ostimCourseId: null,
      decision: null,
      academicYear: '',
      note: '',
    },
    validate: recordValidators,
    validateInputOnBlur: true,
  });

  const submit = async (values) => {
    setSaving(true);
    setError(null);
    try {
      const record = await createEquivalence(toRecordPayload(values));
      setSaved(record);
      form.reset();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container size="sm">
      <Title order={2} mb={4}>Add a past equivalence record</Title>
      <Text c="dimmed" mb="md">
        Saved records appear in the archive search right away. Fields marked * are required.
      </Text>

      {saved && (
        <Alert color="green" mb="md" title="Record saved" withCloseButton onClose={() => setSaved(null)}>
          {saved.hostCourseCode} – {saved.hostCourseName} is now in the archive.{' '}
          <Anchor component={Link} to={`/archive?q=${encodeURIComponent(saved.hostCourseCode)}`}>View it in the archive search</Anchor>
        </Alert>
      )}
      {error && <Alert color="red" mb="md" title="Could not save">{error}</Alert>}

      <Paper withBorder p="lg" radius="md">
        <form onSubmit={form.onSubmit(submit)}>
          <Grid>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select withAsterisk searchable label="Partner university" data={universities.map((u) => ({ value: String(u.id), label: u.name }))} {...form.getInputProps('universityId')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select withAsterisk label="Department" data={departments} {...form.getInputProps('department')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput withAsterisk label="Host course code" placeholder="e.g. EIC0045" {...form.getInputProps('hostCourseCode')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 8 }}>
              <TextInput withAsterisk label="Host course name" placeholder="Course name at the partner university" {...form.getInputProps('hostCourseName')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <NumberInput withAsterisk label="Host course ECTS" allowNegative={false} step={0.5} decimalScale={1} {...form.getInputProps('hostEcts')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 8 }}>
              <Select
                withAsterisk
                searchable
                label="OSTİM course"
                data={ostimCourses.map((c) => ({ value: String(c.id), label: `${c.code} – ${c.name} (${c.ects} ECTS)` }))}
                {...form.getInputProps('ostimCourseId')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select withAsterisk label="Decision" data={[{ value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} {...form.getInputProps('decision')} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput withAsterisk label="Academic year" placeholder="2025-2026" {...form.getInputProps('academicYear')} />
            </Grid.Col>
            <Grid.Col span={12}>
              <Textarea label="Coordinator note (optional)" autosize minRows={2} {...form.getInputProps('note')} />
            </Grid.Col>
            <Grid.Col span={12}>
              <Group>
                <Button type="submit" loading={saving}>Save record</Button>
                <Button variant="default" onClick={() => form.reset()} disabled={saving}>Clear form</Button>
              </Group>
            </Grid.Col>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}
