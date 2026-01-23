# Developer 2 - Task 2.3: Backend Foundation

## Branch Name
`feature/backend-foundation`

## Prerequisites
**IMPORTANT**: This task depends on Developer 1 completing Task 1.1 (project setup).
Wait for the `feature/project-setup` branch to be merged into `ai-working` before starting.

## Context
We are building the backend for an Event Registration System using AWS Lambda with Node.js. This task establishes the foundational utilities, middleware, and type definitions that all Lambda handlers will use.

See `docs/ARCHITECTURE.md` for the full architecture documentation.
See `BDD_REQUIREMENTS.md` for the functional requirements in Gherkin format.

## Your Task
Create the backend foundation including:
- DynamoDB client utility
- Cognito admin client utility
- API response helpers
- Error handler middleware
- Request validation with Zod
- TypeScript interfaces for all entities

## Instructions

### 1. Create the branch
```bash
git checkout ai-working
git pull origin ai-working
git checkout -b feature/backend-foundation
```

### 2. Create TypeScript interfaces
Create `backend/src/types/index.ts`:
```typescript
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
  description: string;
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
  description: string;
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
```

### 3. Create DynamoDB client utility
Create `backend/src/utils/dynamodb.ts`:
```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  TransactWriteCommand,
  GetCommandInput,
  PutCommandInput,
  UpdateCommandInput,
  DeleteCommandInput,
  QueryCommandInput,
  TransactWriteCommandInput,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

export const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || 'EventSystem';

// Helper functions for common operations
export async function getItem<T>(params: Omit<GetCommandInput, 'TableName'>): Promise<T | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
  return (result.Item as T) || null;
}

export async function putItem(params: Omit<PutCommandInput, 'TableName'>): Promise<void> {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function updateItem(params: Omit<UpdateCommandInput, 'TableName'>) {
  return docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function deleteItem(params: Omit<DeleteCommandInput, 'TableName'>): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function query<T>(params: Omit<QueryCommandInput, 'TableName'>): Promise<{
  items: T[];
  lastEvaluatedKey?: Record<string, unknown>;
}> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
  return {
    items: (result.Items as T[]) || [],
    lastEvaluatedKey: result.LastEvaluatedKey,
  };
}

export async function transactWrite(
  params: Omit<TransactWriteCommandInput, 'TableName'>
): Promise<void> {
  await docClient.send(new TransactWriteCommand(params));
}

// GSI names as constants
export const GSI1_NAME = 'GSI1'; // EventsByDate
export const GSI2_NAME = 'GSI2'; // EventsByCreator
export const GSI3_NAME = 'GSI3'; // UserByEmail
```

### 4. Create Cognito admin client utility
Create `backend/src/utils/cognito.ts`:
```typescript
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
  AdminListGroupsForUserCommand,
  ListUsersCommand,
  AdminGetUserCommand,
  ListUsersInGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';

import { UserRole } from '../types';

const client = new CognitoIdentityProviderClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || '';

export async function addUserToGroup(userId: string, groupName: UserRole): Promise<void> {
  await client.send(
    new AdminAddUserToGroupCommand({
      UserPoolId: USER_POOL_ID,
      Username: userId,
      GroupName: groupName,
    })
  );
}

export async function removeUserFromGroup(userId: string, groupName: UserRole): Promise<void> {
  await client.send(
    new AdminRemoveUserFromGroupCommand({
      UserPoolId: USER_POOL_ID,
      Username: userId,
      GroupName: groupName,
    })
  );
}

export async function getUserGroups(userId: string): Promise<UserRole[]> {
  const result = await client.send(
    new AdminListGroupsForUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: userId,
    })
  );
  return (result.Groups?.map((g) => g.GroupName as UserRole) || []).filter(Boolean);
}

export async function listAllUsers(
  limit?: number,
  paginationToken?: string
): Promise<{
  users: Array<{ userId: string; email: string; username: string; enabled: boolean }>;
  nextToken?: string;
}> {
  const result = await client.send(
    new ListUsersCommand({
      UserPoolId: USER_POOL_ID,
      Limit: limit || 60,
      PaginationToken: paginationToken,
    })
  );

  const users =
    result.Users?.map((user) => ({
      userId: user.Username || '',
      email: user.Attributes?.find((a) => a.Name === 'email')?.Value || '',
      username: user.Attributes?.find((a) => a.Name === 'preferred_username')?.Value || user.Username || '',
      enabled: user.Enabled || false,
    })) || [];

  return {
    users,
    nextToken: result.PaginationToken,
  };
}

export async function getUser(
  userId: string
): Promise<{ userId: string; email: string; username: string; enabled: boolean } | null> {
  try {
    const result = await client.send(
      new AdminGetUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: userId,
      })
    );

    return {
      userId: result.Username || '',
      email: result.UserAttributes?.find((a) => a.Name === 'email')?.Value || '',
      username:
        result.UserAttributes?.find((a) => a.Name === 'preferred_username')?.Value ||
        result.Username ||
        '',
      enabled: result.Enabled || false,
    };
  } catch (error) {
    if ((error as { name: string }).name === 'UserNotFoundException') {
      return null;
    }
    throw error;
  }
}

export async function countUsersInGroup(groupName: UserRole): Promise<number> {
  let count = 0;
  let nextToken: string | undefined;

  do {
    const result = await client.send(
      new ListUsersInGroupCommand({
        UserPoolId: USER_POOL_ID,
        GroupName: groupName,
        NextToken: nextToken,
      })
    );
    count += result.Users?.length || 0;
    nextToken = result.NextToken;
  } while (nextToken);

  return count;
}
```

### 5. Create API response helpers
Create `backend/src/utils/response.ts`:
```typescript
import { ApiResponse, ApiError, PaginatedResponse } from '../types';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Content-Type': 'application/json',
};

export function success<T>(data: T, statusCode = 200): ApiResponse<T> {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(data),
  };
}

export function created<T>(data: T): ApiResponse<T> {
  return success(data, 201);
}

export function noContent(): ApiResponse<void> {
  return {
    statusCode: 204,
    headers: CORS_HEADERS,
    body: '',
  };
}

export function paginated<T>(
  items: T[],
  nextToken?: string,
  count?: number
): ApiResponse<PaginatedResponse<T>> {
  return success({
    items,
    nextToken,
    count: count ?? items.length,
  });
}

export function error(message: string, statusCode = 500, details?: unknown): ApiResponse<ApiError> {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify({
      error: message,
      ...(details && { details }),
    }),
  };
}

export function badRequest(message: string, details?: unknown): ApiResponse<ApiError> {
  return error(message, 400, details);
}

export function unauthorized(message = 'Unauthorized'): ApiResponse<ApiError> {
  return error(message, 401);
}

export function forbidden(message = 'Forbidden'): ApiResponse<ApiError> {
  return error(message, 403);
}

export function notFound(message = 'Not found'): ApiResponse<ApiError> {
  return error(message, 404);
}

export function conflict(message: string): ApiResponse<ApiError> {
  return error(message, 409);
}

export function serverError(message = 'Internal server error'): ApiResponse<ApiError> {
  return error(message, 500);
}
```

### 6. Create request validator middleware
Create `backend/src/middleware/validator.ts`:
```typescript
import { z, ZodSchema, ZodError } from 'zod';

import { badRequest } from '../utils/response';
import { ApiResponse, ApiError } from '../types';

export function validateBody<T>(
  body: string | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  if (!body) {
    return {
      success: false,
      response: badRequest('Request body is required'),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return {
      success: false,
      response: badRequest('Invalid JSON in request body'),
    };
  }

  try {
    const data = schema.parse(parsed);
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Validation failed', issues),
      };
    }
    throw err;
  }
}

export function validateQueryParams<T>(
  params: Record<string, string> | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  try {
    const data = schema.parse(params || {});
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Invalid query parameters', issues),
      };
    }
    throw err;
  }
}

export function validatePathParams<T>(
  params: Record<string, string> | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  if (!params) {
    return {
      success: false,
      response: badRequest('Path parameters are required'),
    };
  }

  try {
    const data = schema.parse(params);
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Invalid path parameters', issues),
      };
    }
    throw err;
  }
}

// Common validation schemas
export const schemas = {
  eventId: z.object({
    eventId: z.string().min(1, 'Event ID is required'),
  }),

  userId: z.object({
    userId: z.string().min(1, 'User ID is required'),
  }),

  pagination: z.object({
    limit: z.coerce.number().min(1).max(100).optional().default(20),
    nextToken: z.string().optional(),
  }),

  createEvent: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().min(1, 'Description is required'),
    eventDate: z.string().datetime('Invalid date format. Use ISO 8601'),
    location: z.string().min(1, 'Location is required'),
    maxAttendees: z.number().int().min(0, 'Max attendees must be 0 or greater').default(0),
  }),

  updateEvent: z.object({
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    eventDate: z.string().datetime().optional(),
    location: z.string().min(1).optional(),
    maxAttendees: z.number().int().min(0).optional(),
  }),

  addRole: z.object({
    role: z.enum(['Admin', 'Organizer', 'User']),
  }),

  removeRole: z.object({
    userId: z.string().min(1),
    role: z.enum(['Admin', 'Organizer', 'User']),
  }),
};
```

### 7. Create error handler middleware
Create `backend/src/middleware/errorHandler.ts`:
```typescript
import { APIGatewayProxyHandler, APIGatewayProxyResult } from 'aws-lambda';

import { serverError } from '../utils/response';

export function withErrorHandler(
  handler: APIGatewayProxyHandler
): APIGatewayProxyHandler {
  return async (event, context, callback) => {
    try {
      const result = await handler(event, context, callback);
      return result as APIGatewayProxyResult;
    } catch (err) {
      console.error('Unhandled error:', err);

      // Log additional context for debugging
      console.error('Event:', JSON.stringify(event, null, 2));

      const errorMessage =
        process.env.NODE_ENV === 'development'
          ? (err as Error).message
          : 'Internal server error';

      return serverError(errorMessage);
    }
  };
}
```

### 8. Create auth middleware
Create `backend/src/middleware/auth.ts`:
```typescript
import { ApiGatewayEvent, AuthContext, UserRole } from '../types';
import { unauthorized, forbidden } from '../utils/response';
import { ApiResponse, ApiError } from '../types';

export function getAuthContext(event: ApiGatewayEvent): AuthContext | null {
  const claims = event.requestContext.authorizer?.claims;

  if (!claims) {
    return null;
  }

  // Parse roles from Cognito groups
  const groupsString = claims['cognito:groups'] || '';
  const roles = groupsString
    .split(',')
    .map((r) => r.trim())
    .filter((r) => ['Admin', 'Organizer', 'User'].includes(r)) as UserRole[];

  return {
    userId: claims.sub,
    email: claims.email,
    username: claims['cognito:username'],
    roles: roles.length > 0 ? roles : ['User'], // Default to User if no groups
  };
}

export function requireAuth(
  event: ApiGatewayEvent
): { success: true; auth: AuthContext } | { success: false; response: ApiResponse<ApiError> } {
  const auth = getAuthContext(event);

  if (!auth) {
    return {
      success: false,
      response: unauthorized('Authentication required'),
    };
  }

  return { success: true, auth };
}

export function requireRoles(
  event: ApiGatewayEvent,
  requiredRoles: UserRole[]
):
  | { success: true; auth: AuthContext }
  | { success: false; response: ApiResponse<ApiError> } {
  const authResult = requireAuth(event);

  if (!authResult.success) {
    return authResult;
  }

  const { auth } = authResult;
  const hasRole = requiredRoles.some((role) => auth.roles.includes(role));

  if (!hasRole) {
    return {
      success: false,
      response: forbidden(`Required role: ${requiredRoles.join(' or ')}`),
    };
  }

  return { success: true, auth };
}

export function isAdmin(auth: AuthContext): boolean {
  return auth.roles.includes('Admin');
}

export function isOrganizer(auth: AuthContext): boolean {
  return auth.roles.includes('Organizer');
}

export function canManageEvent(auth: AuthContext, createdBy: string): boolean {
  return isAdmin(auth) || auth.userId === createdBy;
}
```

### 9. Create ULID utility for generating IDs
Create `backend/src/utils/id.ts`:
```typescript
import { ulid } from 'ulid';

export function generateEventId(): string {
  return ulid();
}

export function generateRegistrationId(): string {
  return ulid();
}
```

### 10. Create an index file for easy imports
Create `backend/src/index.ts`:
```typescript
// Re-export all types
export * from './types';

// Re-export utilities
export * from './utils/dynamodb';
export * from './utils/cognito';
export * from './utils/response';
export * from './utils/id';

// Re-export middleware
export * from './middleware/auth';
export * from './middleware/validator';
export * from './middleware/errorHandler';
```

## Success Criteria
- [ ] `backend/src/types/index.ts` - All TypeScript interfaces defined
- [ ] `backend/src/utils/dynamodb.ts` - DynamoDB client with helper functions
- [ ] `backend/src/utils/cognito.ts` - Cognito admin operations
- [ ] `backend/src/utils/response.ts` - API response helpers
- [ ] `backend/src/utils/id.ts` - ULID generation utility
- [ ] `backend/src/middleware/validator.ts` - Zod validation middleware
- [ ] `backend/src/middleware/errorHandler.ts` - Error handling wrapper
- [ ] `backend/src/middleware/auth.ts` - Auth context and role checking
- [ ] `backend/src/index.ts` - Barrel exports
- [ ] TypeScript compiles without errors: `cd backend && npm run build`
- [ ] All files follow ESLint rules: `npm run lint`

## When Complete
1. Commit all changes with message: "feat: add backend foundation utilities and middleware"
2. Push to origin: `git push -u origin feature/backend-foundation`
3. Create a Pull Request to merge into `ai-working` branch
4. Report back: "ARCHITECT TASK COMPLETED: Pull Request #XX"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
