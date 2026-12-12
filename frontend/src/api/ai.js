// EDU-64: API call for AI course suggestions (backend endpoint: EDU-63).
// POST /api/ai/suggestions
//   body: { hostCourseName, description, learningOutcomes }
//   -> { enoughInfo, message?, suggestions: [{ ostimCourse: { id, code, name, ects, description }, similarity }] }
import { apiFetch, USE_MOCK } from './client.js';
import * as mock from './mockData.js';

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

// Demo mode: fixed sample scores so the page can be shown before the backend is ready.
// These numbers are NOT real AI results.
const DEMO_SCORES = [0.62, 0.31, 0.04];

export async function getAiSuggestions({ hostCourseName, description, learningOutcomes }) {
  if (USE_MOCK) {
    await delay();
    const words = (description || '').trim().split(/\s+/).filter((w) => w.length > 2);
    if (words.length < 5) {
      return { enoughInfo: false, message: 'Not enough information', suggestions: [] };
    }
    return {
      enoughInfo: true,
      demo: true,
      suggestions: mock.ostimCourses.slice(0, 3).map((course, i) => ({
        ostimCourse: course,
        similarity: DEMO_SCORES[i],
      })),
    };
  }
  return apiFetch('/api/ai/suggestions', {
    method: 'POST',
    body: JSON.stringify({ hostCourseName, description, learningOutcomes }),
  });
}
