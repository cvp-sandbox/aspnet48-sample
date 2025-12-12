// User-related types
export interface User {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
  createdAt: string;
  updatedAt?: string;
}

export type UserRole = 'Admin' | 'Organizer' | 'User';

export interface UserProfile {
  PK: string; // USER#<userId>
  SK: string; // PROFILE
  email: string;
  username: string;
  roles: UserRole[];
  createdAt: string;
  updatedAt?: string;
  GSI3PK?: string; // email (for lookup)
}

// Event-related types
export interface Event {
  eventId: string;
  name: string;
  description?: string;
  eventDate: string; // ISO 8601 format
  location: string;
  maxAttendees: number; // 0 = unlimited
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  registrationCount: number;
}

export interface EventRecord {
  PK: string; // EVENT#<eventId>
  SK: string; // METADATA
  eventId: string;
  name: string;
  description?: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
  registrationCount: number;
  GSI1PK: string; // EVENTS
  GSI1SK: string; // <eventDate>#<eventId>
  GSI2PK: string; // USER#<createdBy>
  GSI2SK: string; // EVENT#<eventId>
}

// Registration-related types
export interface Registration {
  eventId: string;
  userId: string;
  userEmail?: string;
  registrationDate: string;
}

export interface RegistrationRecord {
  PK: string; // EVENT#<eventId>
  SK: string; // REG#<userId>
  eventId: string;
  userId: string;
  userEmail: string;
  registrationDate: string;
}

export interface UserRegistrationRecord {
  PK: string; // USER#<userId>
  SK: string; // REG#<eventId>
  eventId: string;
  userId: string;
  registrationDate: string;
}

// API types
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface ApiResponse<T = unknown> {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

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

// Request context from Cognito authorizer
export interface AuthContext {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
}

// Lambda event types
export interface ApiGatewayEvent {
  body: string | null;
  headers: Record<string, string>;
  pathParameters: Record<string, string> | null;
  queryStringParameters: Record<string, string> | null;
  requestContext: {
    authorizer?: {
      claims?: {
        sub: string;
        email: string;
        'cognito:username': string;
        'cognito:groups'?: string;
        'custom:roles'?: string;
      };
    };
  };
}

// Cognito trigger types
export * from './cognito';
