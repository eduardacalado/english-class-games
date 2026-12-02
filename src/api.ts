export async function api<T>(path: string, body?: object, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const response = await fetch('/api' + path, body === undefined ? { method } : {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error ?? (window.location.pathname === '/professora' ? 'Falha na conexão.' : 'Connection failed.'));
  }
  return response.status === 204 ? undefined as T : await response.json();
}
