import { fetchAuthSession } from 'aws-amplify/auth';

import { ApiError, PaginatedResponse, Event, Registration, User } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const session = await fetchAuthSession();
    // Use ID token for Cognito User Pool authorizer (contains user claims)
    const token = session.tokens?.idToken?.toString();
    if (token) {
      console.log('[API] ID token present, length:', token.length);
      return {
        Authorization: token,
      };
    } else {
      console.warn('[API] No ID token found in session. tokens:', !!session.tokens);
    }
  } catch (err) {
    console.error('[API] Error fetching auth session:', err);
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
    const errorBody = await response.json().catch(() => ({}));
    // Handle both {error: "..."} and {message: "..."} formats (API Gateway uses "message")
    const errorMessage = errorBody.error || errorBody.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(errorMessage);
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

  get: async (eventId: string) => {
    const response = await request<{ event: Event }>(`/events/${eventId}`);
    return response.event;
  },

  create: async (data: {
    name: string;
    description: string;
    eventDate: string;
    location: string;
    maxAttendees: number;
  }) => {
    const response = await request<{ event: Event }>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.event;
  },

  update: async (eventId: string, data: Partial<Event>) => {
    const response = await request<{ event: Event }>(`/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.event;
  },

  delete: (eventId: string) =>
    request<void>(`/events/${eventId}`, {
      method: 'DELETE',
    }),

  myEvents: async () => {
    const response = await request<{ events: Event[] }>('/events/my-events');
    return { items: response.events, nextToken: undefined };
  },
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
  listUsers: async (params?: { limit?: number; nextToken?: string }): Promise<PaginatedResponse<User>> => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.nextToken) query.set('nextToken', params.nextToken);
    const queryString = query.toString();
    // Backend returns { users: [...], count, nextToken } but PaginatedResponse expects { items: [...] }
    const response = await request<{ users: User[]; count: number; nextToken?: string }>(`/admin/users${queryString ? `?${queryString}` : ''}`);
    return {
      items: response.users || [],
      count: response.count || 0,
      nextToken: response.nextToken,
    };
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
