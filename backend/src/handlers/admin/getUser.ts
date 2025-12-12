import { requireAuth } from '../../middleware/auth';
import { adminService } from '../../services/adminService';
import { success, serverError, forbidden, notFound, badRequest } from '../../utils/response';
import { ApiGatewayEvent, ApiResponse, ApiError, User } from '../../types';

/**
 * GET /admin/users/{userId}
 * Get user details by ID
 * Requires Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ user: User } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
    }

    // Get userId from path parameters
    const userId = event.pathParameters?.userId;
    if (!userId) {
      return badRequest('User ID is required');
    }

    // Get user
    const user = await adminService.getUser(authResult.auth, userId);

    return success({ user });
  } catch (error) {
    console.error('Error getting user:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Admin access required') {
        return forbidden(error.message);
      }
      if (error.message === 'User not found') {
        return notFound('User not found');
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to get user'
    );
  }
};
