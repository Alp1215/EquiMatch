// Small fetch wrapper for the FastAPI backend.
// EDU-42: attaches the active demo role from session storage to every API request.
import { getStoredRole, ROLE_HEADER } from '../auth/roles.js';

const BASE_URL = import.meta.env.VITE_API_URL || '';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function apiFetch(path, options = {}) {
  const role = getStoredRole();
  const headers = {
    'Content-Type': 'application/json',
    ...(role ? { [ROLE_HEADER]: role } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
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
