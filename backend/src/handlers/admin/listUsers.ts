import { requireAuth } from '../../middleware/auth';
import { adminService } from '../../services/adminService';
import { success, serverError, forbidden, badRequest } from '../../utils/response';
import { ApiGatewayEvent, ApiResponse, ApiError, User } from '../../types';

/**
 * GET /admin/users
 * List all users with roles
 * Requires Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ users: User[]; count: number; nextToken?: string } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
    }

    // Get query parameters
    const limit = event.queryStringParameters?.limit
      ? parseInt(event.queryStringParameters.limit, 10)
      : 50;
    const nextToken = event.queryStringParameters?.nextToken;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return badRequest('Limit must be between 1 and 100');
    }

    // List users
    const result = await adminService.listUsers(authResult.auth, limit, nextToken);

    return success({
      users: result.users,
      count: result.users.length,
      nextToken: result.nextToken,
    });
  } catch (error) {
    console.error('Error listing users:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Admin access required') {
        return forbidden(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to list users'
    );
  }
};
