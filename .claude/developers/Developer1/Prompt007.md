# Task: Admin Lambda Handlers Implementation

## Context
You are Developer1 working on the Event Registration System migration. The event handlers have been merged (PR #12). Now we need to implement the Admin Lambda handlers for user and role management.

## Prerequisites
- User repository and service are in place
- API Gateway has admin routes defined with Cognito authorizer
- Backend foundation (types, middleware, utilities) is complete

## Your Task
Implement Lambda handlers for all admin-related API endpoints.

## Branch
Create and work on branch: `feature/admin-handlers`

## Files to Create

### 1. Admin Service (`backend/src/services/adminService.ts`)
```typescript
// Implement admin-specific business logic:
// - listUsers(limit?: number, nextToken?: string): Promise<PaginatedUsers>
// - getUser(userId: string): Promise<UserWithDetails>
// - addRoleToUser(userId: string, role: UserRole): Promise<void>
// - removeRoleFromUser(userId: string, role: UserRole): Promise<void>
//
// Authorization: All methods require Admin role
// Business Rules:
// - Cannot remove the last Admin from the system
// - Valid roles: Admin, Organizer, User
```

### 2. Lambda Handlers (`backend/src/handlers/admin/`)

Create these handler files:

**listUsers.ts** - `GET /admin/users`
- Return paginated list of all users
- Include roles for each user
- Requires Admin role
- Support query params: limit, nextToken

**getUser.ts** - `GET /admin/users/{userId}`
- Return single user details with roles
- Requires Admin role
- 404 if user not found

**addRole.ts** - `POST /admin/users/{userId}/roles`
- Add role to user
- Request body: `{ "role": "Organizer" }`
- Validate role is valid (Admin, Organizer, User)
- Requires Admin role
- 409 if user already has role

**removeRole.ts** - `DELETE /admin/users/{userId}/roles/{role}`
- Remove role from user
- Requires Admin role
- Prevent removing last Admin
- 400 if user doesn't have role

### 3. Update Barrel Exports
- `backend/src/services/index.ts` - add adminService
- `backend/src/handlers/index.ts` - add admin handlers

## Technical Requirements

### Request Validation
```typescript
const addRoleSchema = z.object({
  role: z.enum(['Admin', 'Organizer', 'User']),
});

const userIdSchema = z.object({
  userId: z.string().min(1),
});

const roleParamSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(['Admin', 'Organizer', 'User']),
});
```

### Response Format
```typescript
// List users
{
  users: [{ userId, email, username, roles, createdAt }],
  count: number,
  nextToken?: string
}

// Get user
{
  user: { userId, email, username, roles, createdAt }
}

// Add/Remove role success
{
  message: "Role added/removed successfully"
}
```

### Error Messages
```typescript
// User not found
{ error: "User not found" }

// Already has role
{ error: "User already has the {role} role" }

// Doesn't have role
{ error: "User does not have the {role} role" }

// Last admin protection
{ error: "Cannot remove the last administrator" }

// Unauthorized
{ error: "Admin access required" }
```

### Handler Template
```typescript
import { APIGatewayProxyHandler } from 'aws-lambda';
import { requireAuth, isAdmin } from '../../middleware/auth';
import { adminService } from '../../services/adminService';
import { success, forbidden, errorResponse } from '../../utils/response';
import { ApiGatewayEvent } from '../../types';

export const handler = async (event: ApiGatewayEvent) => {
  try {
    const authResult = requireAuth(event);
    if (!authResult.success) return authResult.response;

    // Check admin role
    if (!isAdmin(authResult.auth)) {
      return forbidden('Admin access required');
    }

    // ... handler logic
    return success(data);
  } catch (error) {
    return errorResponse(error);
  }
};
```

## Success Criteria
1. All 4 handler files created and properly typed
2. Admin service with proper authorization checks
3. Last-admin protection implemented
4. Proper error messages for all scenarios
5. TypeScript compiles without errors
6. ESLint passes (or only has false-positive module resolution warnings)
7. Follows existing code patterns

## Testing Your Work
```bash
cd backend
npm run build
```

## Deliverables
1. Commit your changes with message: `feat: implement admin lambda handlers`
2. Push to `feature/admin-handlers` branch
3. Create Pull Request to `ai-working` branch

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
