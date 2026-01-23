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

// Get userPoolId from environment or passed parameter
// For Cognito triggers, the userPoolId should be passed from the event
const getPoolId = (userPoolId?: string): string => {
  return userPoolId || process.env.COGNITO_USER_POOL_ID || '';
};

export async function addUserToGroup(userId: string, groupName: UserRole, userPoolId?: string): Promise<void> {
  await client.send(
    new AdminAddUserToGroupCommand({
      UserPoolId: getPoolId(userPoolId),
      Username: userId,
      GroupName: groupName,
    })
  );
}

export async function removeUserFromGroup(userId: string, groupName: UserRole, userPoolId?: string): Promise<void> {
  await client.send(
    new AdminRemoveUserFromGroupCommand({
      UserPoolId: getPoolId(userPoolId),
      Username: userId,
      GroupName: groupName,
    })
  );
}

export async function getUserGroups(userId: string, userPoolId?: string): Promise<UserRole[]> {
  const result = await client.send(
    new AdminListGroupsForUserCommand({
      UserPoolId: getPoolId(userPoolId),
      Username: userId,
    })
  );
  return (result.Groups?.map((g) => g.GroupName as UserRole) || []).filter(Boolean);
}

export async function listAllUsers(
  limit?: number,
  paginationToken?: string,
  userPoolId?: string
): Promise<{
  users: Array<{ userId: string; email: string; username: string; enabled: boolean }>;
  nextToken?: string;
}> {
  const result = await client.send(
    new ListUsersCommand({
      UserPoolId: getPoolId(userPoolId),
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
  userId: string,
  userPoolId?: string
): Promise<{ userId: string; email: string; username: string; enabled: boolean } | null> {
  try {
    const result = await client.send(
      new AdminGetUserCommand({
        UserPoolId: getPoolId(userPoolId),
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

export async function countUsersInGroup(groupName: UserRole, userPoolId?: string): Promise<number> {
  let count = 0;
  let nextToken: string | undefined;

  do {
    const result = await client.send(
      new ListUsersInGroupCommand({
        UserPoolId: getPoolId(userPoolId),
        GroupName: groupName,
        NextToken: nextToken,
      })
    );
    count += result.Users?.length || 0;
    nextToken = result.NextToken;
  } while (nextToken);

  return count;
}
