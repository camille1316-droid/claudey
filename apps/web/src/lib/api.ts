const BASE = '/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (email: string, password: string) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: { id: string; email: string } }>('/auth/me'),
  },
  business: {
    get: () => request('/business'),
    save: (data: unknown) => request('/business', { method: 'PUT', body: JSON.stringify(data) }),
  },
  generate: {
    create: (data: { topic: string; platforms: string[]; tone_override?: string }) =>
      request('/generate', { method: 'POST', body: JSON.stringify(data) }),
    history: () => request('/generate/history'),
  },
  posts: {
    list: (status?: string) => request(`/posts${status ? `?status=${status}` : ''}`),
    get: (id: string) => request(`/posts/${id}`),
    approve: (id: string) => request(`/posts/${id}/approve`, { method: 'PATCH' }),
    discard: (id: string) => request(`/posts/${id}/discard`, { method: 'PATCH' }),
    schedule: (id: string, scheduled_for: string) =>
      request(`/posts/${id}/schedule`, { method: 'PATCH', body: JSON.stringify({ scheduled_for }) }),
    delete: (id: string) => request(`/posts/${id}`, { method: 'DELETE' }),
    updateVariant: (postId: string, variantId: string, data: { edited_caption?: string; edited_hashtags?: string[] }) =>
      request(`/posts/${postId}/variants/${variantId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },
  publish: {
    now: (postId: string, platforms: string[], image_url?: string) =>
      request(`/publish/${postId}`, { method: 'POST', body: JSON.stringify({ platforms, image_url }) }),
  },
  platforms: {
    list: () => request('/platforms'),
    validate: (platform: string) => request(`/platforms/${platform}/validate`),
    disconnectInstagram: () => request('/platforms/instagram/disconnect', { method: 'POST' }),
    disconnectTikTok: () => request('/platforms/tiktok/disconnect', { method: 'POST' }),
  },
};
