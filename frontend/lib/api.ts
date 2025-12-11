import { fetchAuthSession } from 'aws-amplify/auth';

import { ApiError, PaginatedResponse, Event, Registration, User } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.accessToken?.toString();
    if (token) {
      return {
        Authorization: `Bearer ${token}`,
      };
    }
  } catch {
    // Not authenticated
  }
  return {};
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error: ApiError = await response.json().catch(() => ({
      error: `HTTP ${response.status}: ${response.statusText}`,
    }));
    throw new Error(error.error || 'An error occurred');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Event API
export const eventsApi = {
  list: (params?: { limit?: number; nextToken?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.nextToken) query.set('nextToken', params.nextToken);
    const queryString = query.toString();
    return request<PaginatedResponse<Event>>(`/events${queryString ? `?${queryString}` : ''}`);
  },

  get: (eventId: string) => request<Event>(`/events/${eventId}`),

  create: (data: {
    name: string;
    description: string;
    eventDate: string;
    location: string;
    maxAttendees: number;
  }) =>
    request<Event>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (eventId: string, data: Partial<Event>) =>
    request<Event>(`/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (eventId: string) =>
    request<void>(`/events/${eventId}`, {
      method: 'DELETE',
    }),

  myEvents: () => request<PaginatedResponse<Event>>('/events/my-events'),
};

// Registration API
export const registrationsApi = {
  register: (eventId: string) =>
    request<{ message: string; registration: Registration }>(`/events/${eventId}/register`, {
      method: 'POST',
    }),

  cancel: (eventId: string) =>
    request<void>(`/events/${eventId}/register`, {
      method: 'DELETE',
    }),

  myRegistrations: () => request<PaginatedResponse<Registration>>('/registrations'),

  eventRegistrations: (eventId: string) =>
    request<PaginatedResponse<Registration>>(`/events/${eventId}/registrations`),
};

// Admin API
export const adminApi = {
  listUsers: (params?: { limit?: number; nextToken?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.nextToken) query.set('nextToken', params.nextToken);
    const queryString = query.toString();
    return request<PaginatedResponse<User>>(`/admin/users${queryString ? `?${queryString}` : ''}`);
  },

  getUser: (userId: string) => request<User & { roles: string[] }>(`/admin/users/${userId}`),

  addRole: (userId: string, role: string) =>
    request<{ message: string }>(`/admin/users/${userId}/roles`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  removeRole: (userId: string, role: string) =>
    request<void>(`/admin/users/${userId}/roles/${role}`, {
      method: 'DELETE',
    }),
};
