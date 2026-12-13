// Small fetch wrapper for the FastAPI backend.
// EDU-42 (Alperen) adds the chosen role to every request here.
const BASE_URL = import.meta.env.VITE_API_URL || '';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function apiFetch(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body.detail) message = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // response had no JSON body
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}
