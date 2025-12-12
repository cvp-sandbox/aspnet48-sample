import { requireAuth } from '../../middleware/auth';
import { adminService } from '../../services/adminService';
import { success, serverError, forbidden, notFound, badRequest } from '../../utils/response';
import { ApiGatewayEvent, ApiResponse, ApiError, UserRole } from '../../types';

const VALID_ROLES: UserRole[] = ['Admin', 'Organizer', 'User'];

/**
 * DELETE /admin/users/{userId}/roles/{role}
 * Remove role from user
 * Requires Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ message: string } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
    }

    // Get parameters from path
    const userId = event.pathParameters?.userId;
    const role = event.pathParameters?.role as UserRole;

    if (!userId) {
      return badRequest('User ID is required');
    }

    if (!role) {
      return badRequest('Role is required');
    }

    // Validate role
    if (!VALID_ROLES.includes(role)) {
      return badRequest(`Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`);
    }

    // Remove role from user
    await adminService.removeRoleFromUser(authResult.auth, userId, role);

    return success({ message: 'Role removed successfully' });
  } catch (error) {
    console.error('Error removing role:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Admin access required') {
        return forbidden(error.message);
      }
      if (error.message === 'User not found') {
        return notFound('User not found');
      }
      if (error.message.includes('does not have the')) {
        return badRequest(error.message);
      }
      if (error.message.includes('Cannot remove the last administrator')) {
        return badRequest(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to remove role'
    );
  }
};
