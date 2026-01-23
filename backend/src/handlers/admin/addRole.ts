import { z } from 'zod';

import { requireAuth } from '../../middleware/auth';
import { adminService } from '../../services/adminService';
import { success, serverError, forbidden, notFound, badRequest, conflict } from '../../utils/response';
import { ApiGatewayEvent, ApiResponse, ApiError } from '../../types';

const addRoleSchema = z.object({
  role: z.enum(['Admin', 'Organizer', 'User']),
});

/**
 * POST /admin/users/{userId}/roles
 * Add role to user
 * Requires Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ message: string } | ApiError>> => {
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

    // Parse and validate request body
    if (!event.body) {
      return badRequest('Request body is required');
    }

    let body: unknown;
    try {
      body = JSON.parse(event.body);
    } catch {
      return badRequest('Invalid JSON in request body');
    }

    const validationResult = addRoleSchema.safeParse(body);
    if (!validationResult.success) {
      return badRequest('Invalid request data', validationResult.error.errors);
    }

    // Add role to user
    await adminService.addRoleToUser(authResult.auth, userId, validationResult.data.role);

    return success({ message: 'Role added successfully' });
  } catch (error) {
    console.error('Error adding role:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Admin access required') {
        return forbidden(error.message);
      }
      if (error.message === 'User not found') {
        return notFound('User not found');
      }
      if (error.message.includes('already has the')) {
        return conflict(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to add role'
    );
  }
};
