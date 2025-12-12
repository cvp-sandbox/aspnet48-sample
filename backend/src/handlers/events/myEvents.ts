import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError, Event } from '../../types';
import { success, serverError, forbidden } from '../../utils/response';

/**
 * GET /events/my-events
 * Get events created by the current user
 * Requires Organizer or Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ events: Event[] } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
    }

    // Get user's created events
    const events = await eventService.getMyEvents(authResult.auth);

    return success({ events });
  } catch (error) {
    console.error('Error getting my events:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message.includes('Only Organizers and Administrators')) {
        return forbidden(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to get my events'
    );
  }
};
