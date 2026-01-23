# Task: Event Lambda Handlers Implementation

## Context
You are Developer1 working on the Event Registration System migration. The API Gateway with mock integrations has been merged (PR #7). Now we need to implement the actual Lambda handlers for event operations.

## Prerequisites
- API Gateway Stack is deployed with Cognito authorizer
- Backend foundation (types, middleware, utilities) is in place
- User repository and service layers are implemented
- DynamoDB table with single-table design exists

## Your Task
Implement Lambda handlers for all event-related API endpoints.

## Branch
Create and work on branch: `feature/event-handlers`

## Files to Create

### 1. Event Repository (`backend/src/repositories/eventRepository.ts`)
```typescript
// Implement these functions:
// - createEvent(event: CreateEventInput): Promise<Event>
// - getEventById(eventId: string): Promise<Event | null>
// - updateEvent(eventId: string, updates: UpdateEventInput): Promise<Event>
// - deleteEvent(eventId: string): Promise<void>
// - listEvents(limit?: number, lastKey?: string): Promise<PaginatedResult<Event>>
// - getEventsByCreator(userId: string): Promise<Event[]>
// - incrementRegistrationCount(eventId: string): Promise<void>
// - decrementRegistrationCount(eventId: string): Promise<void>
```

### 2. Event Service (`backend/src/services/eventService.ts`)
```typescript
// Implement business logic:
// - createEvent(userId: string, input: CreateEventInput): Promise<Event>
// - getEvent(eventId: string): Promise<Event>
// - updateEvent(userId: string, eventId: string, updates: UpdateEventInput): Promise<Event>
// - deleteEvent(userId: string, eventId: string): Promise<void>
// - listEvents(params: ListEventsParams): Promise<PaginatedResult<Event>>
// - getMyEvents(userId: string): Promise<Event[]>
//
// Authorization rules:
// - Create: Organizer or Admin role required
// - Update/Delete: Event creator OR Admin only
// - List/Get: Any authenticated user
```

### 3. Lambda Handlers (`backend/src/handlers/events/`)

Create these handler files:

**list.ts** - `GET /events`
- Return paginated list of events
- Support query params: limit, lastKey
- Order by event date

**get.ts** - `GET /events/{eventId}`
- Return single event details
- Include registration count
- 404 if not found

**create.ts** - `POST /events`
- Validate required fields (name, eventDate, location)
- eventDate must be in future
- maxAttendees defaults to 0 (unlimited)
- Requires Organizer or Admin role

**update.ts** - `PUT /events/{eventId}`
- Partial updates allowed
- Only creator or Admin can update
- Cannot change createdBy

**delete.ts** - `DELETE /events/{eventId}`
- Only creator or Admin can delete
- Should handle cascading (registrations - future consideration)

**myEvents.ts** - `GET /events/my-events`
- Return events created by current user
- Requires Organizer or Admin role

### 4. Update Barrel Exports
- `backend/src/repositories/index.ts` - add eventRepository
- `backend/src/services/index.ts` - add eventService
- `backend/src/handlers/index.ts` - create and export all handlers

## Technical Requirements

### DynamoDB Access Patterns
```
Create Event:
  PK: EVENT#{eventId}
  SK: METADATA
  GSI1PK: EVENTS
  GSI1SK: {eventDate}#{eventId}
  GSI2PK: USER#{createdBy}
  GSI2SK: EVENT#{eventId}

List Events (by date):
  Query GSI1 where GSI1PK = "EVENTS"

Get My Events:
  Query GSI2 where GSI2PK = USER#{userId}
```

### Request Validation (use Zod)
```typescript
const createEventSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  eventDate: z.string().datetime(),
  location: z.string().min(1).max(500),
  maxAttendees: z.number().int().min(0).default(0),
});
```

### Response Format
```typescript
// Success
{
  statusCode: 200,
  body: JSON.stringify({ event: {...} }),
  headers: { 'Content-Type': 'application/json', ...corsHeaders }
}

// Error
{
  statusCode: 400|403|404|500,
  body: JSON.stringify({ error: 'message' }),
  headers: { 'Content-Type': 'application/json', ...corsHeaders }
}
```

### Handler Template
```typescript
import { APIGatewayProxyHandler } from 'aws-lambda';
import { getUserFromEvent, requireRoles } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { successResponse, errorResponse } from '../../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const user = getUserFromEvent(event);
    // ... handler logic
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
};
```

## Success Criteria
1. All 6 handler files created and properly typed
2. Event repository with all DynamoDB operations
3. Event service with business logic and authorization
4. Request validation using Zod schemas
5. Proper error handling with meaningful messages
6. TypeScript compiles without errors
7. ESLint passes with no errors
8. Follows existing code patterns from userRepository/userService

## Testing Your Work
```bash
cd backend
npm run build
npm run lint
```

## Deliverables
1. Commit your changes with message: `feat: implement event lambda handlers`
2. Push to `feature/event-handlers` branch
3. Create Pull Request to `ai-working` branch with:
   - Summary of implemented handlers
   - List of DynamoDB access patterns used
   - Any assumptions made

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
