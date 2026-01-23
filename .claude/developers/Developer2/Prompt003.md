# Task: Registration Lambda Handlers Implementation

## Context
You are Developer2 working on the Event Registration System migration. The User Repository/Service has been merged (PR #8). Now we need to implement the Lambda handlers for registration operations.

## Prerequisites
- API Gateway Stack is deployed with Cognito authorizer
- Backend foundation (types, middleware, utilities) is in place
- User repository and service layers are implemented
- DynamoDB table with single-table design exists

## Your Task
Implement Lambda handlers for all registration-related API endpoints.

## Branch
Create and work on branch: `feature/registration-handlers`

## Files to Create

### 1. Registration Repository (`backend/src/repositories/registrationRepository.ts`)
```typescript
// Implement these functions using DynamoDB transactions where needed:
// - createRegistration(eventId: string, userId: string, userEmail: string): Promise<Registration>
// - deleteRegistration(eventId: string, userId: string): Promise<void>
// - getRegistration(eventId: string, userId: string): Promise<Registration | null>
// - getEventRegistrations(eventId: string): Promise<Registration[]>
// - getUserRegistrations(userId: string): Promise<Registration[]>
// - isUserRegistered(eventId: string, userId: string): Promise<boolean>
```

### 2. Registration Service (`backend/src/services/registrationService.ts`)
```typescript
// Implement business logic:
// - register(userId: string, userEmail: string, eventId: string): Promise<Registration>
// - cancelRegistration(userId: string, eventId: string): Promise<void>
// - getMyRegistrations(userId: string): Promise<RegistrationWithEvent[]>
// - getEventRegistrations(userId: string, eventId: string): Promise<Registration[]>
//
// Business Rules:
// - Cannot register for same event twice
// - Cannot register if event is at full capacity (unless maxAttendees = 0)
// - Only creator or Admin can view event registrations
// - Registration count must be updated atomically with registration
```

### 3. Lambda Handlers (`backend/src/handlers/registrations/`)

Create these handler files:

**register.ts** - `POST /events/{eventId}/register`
- Register current user for event
- Check capacity before registering
- Prevent duplicate registrations
- Update event registration count atomically
- Return success message with registration details

**cancel.ts** - `DELETE /events/{eventId}/register`
- Cancel current user's registration
- Verify user is registered
- Decrement event registration count atomically
- Return success message

**list.ts** - `GET /registrations`
- Return current user's registrations
- Include event details for each registration
- Sort by registration date (newest first)

**eventRegistrations.ts** - `GET /events/{eventId}/registrations`
- Return all registrations for an event
- Only accessible by event creator or Admin
- Include user email for each registration

### 4. Update Barrel Exports
- `backend/src/repositories/index.ts` - add registrationRepository
- `backend/src/services/index.ts` - add registrationService
- `backend/src/handlers/index.ts` - export registration handlers

## Technical Requirements

### DynamoDB Access Patterns
```
User Registration for Event:
  PK: USER#{userId}
  SK: REG#{eventId}
  Attributes: registrationDate, eventId

Event Registration Record:
  PK: EVENT#{eventId}
  SK: REG#{userId}
  Attributes: registrationDate, userEmail

List User's Registrations:
  Query where PK = USER#{userId} and SK begins_with "REG#"

List Event's Registrations:
  Query where PK = EVENT#{eventId} and SK begins_with "REG#"
```

### DynamoDB Transaction for Registration
```typescript
// Must atomically:
// 1. Create USER#{userId}/REG#{eventId} item
// 2. Create EVENT#{eventId}/REG#{userId} item
// 3. Increment registrationCount on EVENT#{eventId}/METADATA
// 4. Check that registrationCount < maxAttendees (if maxAttendees > 0)

import { TransactWriteCommand, TransactWriteCommandInput } from '@aws-sdk/lib-dynamodb';
```

### Response Messages (match original app)
```typescript
// Registration success
{ message: "You have successfully registered for this event." }

// Already registered
{ error: "You are already registered for this event." }

// Event full
{ error: "This event is already at full capacity." }

// Cancellation success
{ message: "Your registration has been cancelled." }

// Not registered
{ error: "You are not registered for this event." }
```

### Handler Template
```typescript
import { APIGatewayProxyHandler } from 'aws-lambda';
import { getUserFromEvent } from '../../middleware/auth';
import { registrationService } from '../../services/registrationService';
import { successResponse, errorResponse } from '../../utils/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const user = getUserFromEvent(event);
    const eventId = event.pathParameters?.eventId;

    if (!eventId) {
      return errorResponse(new Error('Event ID required'), 400);
    }

    // ... handler logic
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
};
```

## Success Criteria
1. All 4 handler files created and properly typed
2. Registration repository with transactional DynamoDB operations
3. Registration service with business logic and capacity checking
4. Atomic registration count updates using DynamoDB transactions
5. Proper error messages matching original application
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
1. Commit your changes with message: `feat: implement registration lambda handlers`
2. Push to `feature/registration-handlers` branch
3. Create Pull Request to `ai-working` branch with:
   - Summary of implemented handlers
   - Explanation of transaction usage for atomic operations
   - Business rules implemented

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
