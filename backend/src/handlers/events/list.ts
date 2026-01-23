import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError, Event } from '../../types';
import { success, serverError, badRequest } from '../../utils/response';

/**
 * GET /events
 * List all events ordered by date
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ events: Event[] } | ApiError>> => {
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

    // Validate limit
    if (limit < 1 || limit > 100) {
      return badRequest('Limit must be between 1 and 100');
    }

    // List events
    const events = await eventService.listEvents({ limit });

    // Return in paginated format expected by frontend
    return success({ items: events, nextToken: undefined });
  } catch (error) {
    console.error('Error listing events:', error);
    return serverError(
      error instanceof Error ? error.message : 'Failed to list events'
    );
  }
};
