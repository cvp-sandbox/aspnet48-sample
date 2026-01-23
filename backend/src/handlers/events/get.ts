import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError, Event } from '../../types';
import { success, notFound, badRequest, serverError } from '../../utils/response';

/**
 * GET /events/{eventId}
 * Get event details by ID
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ event: Event } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
    }

    // Get eventId from path parameters
    const eventId = event.pathParameters?.eventId;
    if (!eventId) {
      return badRequest('Event ID is required');
    }

    // Get event
    const eventData = await eventService.getEvent(eventId);
    return success({ event: eventData });
  } catch (error) {
    console.error('Error getting event:', error);

    if (error instanceof Error && error.message === 'Event not found') {
      return notFound('Event not found');
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to get event'
    );
  }
};
