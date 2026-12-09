export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, body?: object, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const response = await fetch('/api' + path, body === undefined ? { method } : {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new ApiError(result.error ?? (window.location.pathname.startsWith('/professora') ? 'Falha na conexão.' : 'Connection failed.'), response.status);
  }
  return response.status === 204 ? undefined as T : await response.json();
}
