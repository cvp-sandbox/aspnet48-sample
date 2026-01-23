// User types
export type UserRole = 'Admin' | 'Organizer' | 'User';

export interface User {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
  createdAt?: string;
}

export interface UserWithRoles extends User {
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Event types
export interface Event {
  eventId: string;
  name: string;
  description: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
  createdBy: string;
  createdAt: string;
  registrationCount: number;
}

export interface CreateEventInput {
  name: string;
  description: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
}

export interface UpdateEventInput {
  name?: string;
  description?: string;
  eventDate?: string;
  location?: string;
  maxAttendees?: number;
}

// Registration types
export interface Registration {
  eventId: string;
  userId: string;
  userEmail?: string;
  registrationDate: string;
  event?: Event;
}

export interface RegistrationWithEvent extends Registration {
  event: Event;
}

// API types
export interface ApiError {
  error: string;
  message?: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextToken?: string;
  count: number;
}
