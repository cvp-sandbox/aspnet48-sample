import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError } from '../../types';
import { noContent, badRequest, notFound, serverError, forbidden } from '../../utils/response';

/**
 * DELETE /events/{eventId}
 * Delete an event
 * Only event creator or Admin can delete
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<void | ApiError>> => {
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

    // Delete event
    await eventService.deleteEvent(authResult.auth, eventId);

    return noContent();
  } catch (error) {
    console.error('Error deleting event:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Event not found') {
        return notFound('Event not found');
      }
      if (error.message.includes('Only the event creator or an Administrator')) {
        return forbidden(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to delete event'
    );
  }
};
