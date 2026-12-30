export const API = 'http://127.0.0.1:8000';

export async function apiFetch(path, { method = 'GET', body, actorId } = {}) {
  const qs = actorId ? `${path.includes('?') ? '&' : '?'}actorId=${actorId}` : '';
  return fetch(`${API}${path}${qs}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}