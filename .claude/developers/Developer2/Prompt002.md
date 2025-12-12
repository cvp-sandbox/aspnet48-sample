# Developer 2 - Task 2.4: User Repository & Service

## Branch Name
`feature/user-service`

## Context
Backend foundation is complete with utilities and middleware. This task implements the user repository for DynamoDB operations and the user service for business logic.

## Your Task
Create:
- User repository for DynamoDB operations
- User service with business logic
- Integration with Cognito for user management

## Instructions

### 1. Create the branch
```bash
git fetch origin
git checkout ai-working
git pull origin ai-working
git checkout -b feature/user-service
```

### 2. Create the User Repository
Create `backend/src/repositories/userRepository.ts`:
```typescript
import { getItem, putItem, query, GSI3_NAME, TABLE_NAME } from '../utils/dynamodb';
import { UserProfile, UserRole } from '../types';

const PK_PREFIX = 'USER#';
const SK_PROFILE = 'PROFILE';

export interface CreateUserInput {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
}

export const userRepository = {
  /**
   * Get user profile by ID
   */
  async getUserById(userId: string): Promise<UserProfile | null> {
    return getItem<UserProfile>({
      Key: {
        PK: `${PK_PREFIX}${userId}`,
        SK: SK_PROFILE,
      },
    });
  },

  /**
   * Get user by email using GSI3
   */
  async getUserByEmail(email: string): Promise<UserProfile | null> {
    const result = await query<UserProfile>({
      IndexName: GSI3_NAME,
      KeyConditionExpression: 'GSI3PK = :email',
      ExpressionAttributeValues: {
        ':email': email,
      },
      Limit: 1,
    });

    return result.items[0] || null;
  },

  /**
   * Create or update user profile
   */
  async createUser(input: CreateUserInput): Promise<UserProfile> {
    const now = new Date().toISOString();
    const user: UserProfile = {
      PK: `${PK_PREFIX}${input.userId}`,
      SK: SK_PROFILE,
      email: input.email,
      username: input.username,
      roles: input.roles,
      createdAt: now,
      GSI3PK: input.email,
    };

    await putItem({ Item: user });
    return user;
  },

  /**
   * Update user roles
   */
  async updateUserRoles(userId: string, roles: UserRole[]): Promise<void> {
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    await putItem({
      Item: {
        ...user,
        roles,
        updatedAt: new Date().toISOString(),
      },
    });
  },

  /**
   * Check if user exists
   */
  async userExists(userId: string): Promise<boolean> {
    const user = await this.getUserById(userId);
    return user !== null;
  },
};
```

### 3. Create the User Service
Create `backend/src/services/userService.ts`:
```typescript
import { userRepository, CreateUserInput } from '../repositories/userRepository';
import * as cognito from '../utils/cognito';
import { UserProfile, UserRole, User } from '../types';

export const userService = {
  /**
   * Get user with roles from both DynamoDB and Cognito
   */
  async getUser(userId: string): Promise<User | null> {
    // Get user from Cognito
    const cognitoUser = await cognito.getUser(userId);
    if (!cognitoUser) {
      return null;
    }

    // Get roles from Cognito groups
    const roles = await cognito.getUserGroups(userId);

    return {
      userId: cognitoUser.userId,
      email: cognitoUser.email,
      username: cognitoUser.username,
      roles: roles.length > 0 ? roles : ['User'],
    };
  },

  /**
   * List all users from Cognito
   */
  async listUsers(limit?: number, nextToken?: string): Promise<{
    users: User[];
    nextToken?: string;
  }> {
    const result = await cognito.listAllUsers(limit, nextToken);

    // Get roles for each user
    const usersWithRoles = await Promise.all(
      result.users.map(async (user) => {
        const roles = await cognito.getUserGroups(user.userId);
        return {
          userId: user.userId,
          email: user.email,
          username: user.username,
          roles: roles.length > 0 ? roles : ['User' as UserRole],
        };
      })
    );

    return {
      users: usersWithRoles,
      nextToken: result.nextToken,
    };
  },

  /**
   * Add role to user
   */
  async addRole(userId: string, role: UserRole): Promise<void> {
    // Verify user exists
    const user = await cognito.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if user already has role
    const currentRoles = await cognito.getUserGroups(userId);
    if (currentRoles.includes(role)) {
      throw new Error(`User already has the ${role} role`);
    }

    // Add to Cognito group
    await cognito.addUserToGroup(userId, role);
  },

  /**
   * Remove role from user
   */
  async removeRole(userId: string, role: UserRole): Promise<void> {
    // Verify user exists
    const user = await cognito.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if user has the role
    const currentRoles = await cognito.getUserGroups(userId);
    if (!currentRoles.includes(role)) {
      throw new Error(`User does not have the ${role} role`);
    }

    // Prevent removing last admin
    if (role === 'Admin') {
      const adminCount = await cognito.countUsersInGroup('Admin');
      if (adminCount <= 1) {
        throw new Error('Cannot remove the last administrator.');
      }
    }

    // Remove from Cognito group
    await cognito.removeUserFromGroup(userId, role);
  },

  /**
   * Sync user to DynamoDB after Cognito registration
   * Called by post-confirmation trigger
   */
  async syncUserFromCognito(userId: string, email: string, username: string): Promise<UserProfile> {
    // Check if this is the first user
    const { users } = await cognito.listAllUsers(1);
    const isFirstUser = users.length <= 1;

    // Determine initial roles
    const roles: UserRole[] = isFirstUser ? ['Admin', 'User'] : ['User'];

    // Add to Cognito groups
    for (const role of roles) {
      await cognito.addUserToGroup(userId, role);
    }

    // Create user profile in DynamoDB
    const input: CreateUserInput = {
      userId,
      email,
      username: username || email,
      roles,
    };

    return userRepository.createUser(input);
  },

  /**
   * Check if user has specific role
   */
  async hasRole(userId: string, role: UserRole): Promise<boolean> {
    const roles = await cognito.getUserGroups(userId);
    return roles.includes(role);
  },

  /**
   * Check if user is admin
   */
  async isAdmin(userId: string): Promise<boolean> {
    return this.hasRole(userId, 'Admin');
  },
};
```

### 4. Create barrel export for repositories
Create `backend/src/repositories/index.ts`:
```typescript
export * from './userRepository';
```

### 5. Create barrel export for services
Create `backend/src/services/index.ts`:
```typescript
export * from './userService';
```

### 6. Update main index to export new modules
Update `backend/src/index.ts`:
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

// Re-export repositories
export * from './repositories';

// Re-export services
export * from './services';
```

### 7. Verify build succeeds
```bash
cd backend
npm run build
```

## Success Criteria
- [ ] `backend/src/repositories/userRepository.ts` - DynamoDB operations
- [ ] `backend/src/services/userService.ts` - Business logic
- [ ] `backend/src/repositories/index.ts` - Barrel export
- [ ] `backend/src/services/index.ts` - Barrel export
- [ ] Updated `backend/src/index.ts` with new exports
- [ ] `npm run build` succeeds
- [ ] `npm run lint` passes

## When Complete
1. Commit: "feat: implement user repository and service with Cognito integration"
2. Push: `git push -u origin feature/user-service`
3. Report: "ARCHITECT TASK COMPLETED: feature/user-service ready for review"
