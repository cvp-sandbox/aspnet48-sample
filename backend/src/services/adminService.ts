import { AuthContext, User, UserRole } from '../types';
import { userService } from './userService';
import { isAdmin } from '../middleware/auth';

export const adminService = {
  /**
   * List all users
   * Requires Admin role
   */
  async listUsers(
    auth: AuthContext,
    limit?: number,
    nextToken?: string
  ): Promise<{
    users: User[];
    nextToken?: string;
  }> {
    // Verify admin role
    if (!isAdmin(auth)) {
      throw new Error('Admin access required');
    }

    return userService.listUsers(limit, nextToken);
  },

  /**
   * Get user by ID
   * Requires Admin role
   */
  async getUser(auth: AuthContext, userId: string): Promise<User> {
    // Verify admin role
    if (!isAdmin(auth)) {
      throw new Error('Admin access required');
    }

    const user = await userService.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    return user;
  },

  /**
   * Add role to user
   * Requires Admin role
   */
  async addRoleToUser(auth: AuthContext, userId: string, role: UserRole): Promise<void> {
    // Verify admin role
    if (!isAdmin(auth)) {
      throw new Error('Admin access required');
    }

    // Delegate to userService which handles validation
    await userService.addRole(userId, role);
  },

  /**
   * Remove role from user
   * Requires Admin role
   */
  async removeRoleFromUser(auth: AuthContext, userId: string, role: UserRole): Promise<void> {
    // Verify admin role
    if (!isAdmin(auth)) {
      throw new Error('Admin access required');
    }

    // Delegate to userService which handles last-admin protection
    await userService.removeRole(userId, role);
  },
};
