import { UserProfile, UserRole } from '../types';
import { getItem, GSI3_NAME, putItem, query } from '../utils/dynamodb';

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
