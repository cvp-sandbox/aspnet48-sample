import { CreateUserInput, userRepository } from '../repositories/userRepository';
import { User, UserProfile, UserRole } from '../types';
import * as cognito from '../utils/cognito';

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
      createdAt: new Date().toISOString(),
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
          roles: roles.length > 0 ? roles : (['User'] as UserRole[]),
          createdAt: new Date().toISOString(),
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
   * @param userPoolId - The Cognito User Pool ID from the trigger event
   */
  async syncUserFromCognito(userId: string, email: string, username: string, userPoolId?: string): Promise<UserProfile> {
    // Check if this is the first user by counting users in Admin group
    // If no admins exist yet, this user becomes the first admin
    const adminCount = await cognito.countUsersInGroup('Admin', userPoolId);
    const isFirstUser = adminCount === 0;

    // Determine initial roles
    const roles: UserRole[] = isFirstUser ? ['Admin', 'User'] : ['User'];

    // Add to Cognito groups
    for (const role of roles) {
      await cognito.addUserToGroup(userId, role, userPoolId);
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
