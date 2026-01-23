import { z } from 'zod';

import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError, Event } from '../../types';
import { created, badRequest, serverError, forbidden } from '../../utils/response';

const createEventSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  eventDate: z.string().datetime(),
  location: z.string().min(1).max(500),
  maxAttendees: z.number().int().min(0).default(0),
});

/**
 * POST /events
 * Create a new event
 * Requires Organizer or Admin role
 */
export const handler = async (event: ApiGatewayEvent): Promise<ApiResponse<{ event: Event } | ApiError>> => {
  try {
    // Require authentication
    const authResult = requireAuth(event);
    if (!authResult.success) {
      return authResult.response;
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

    const validationResult = createEventSchema.safeParse(body);
    if (!validationResult.success) {
      return badRequest('Invalid request data', validationResult.error.errors);
    }

    // Create event
    const newEvent = await eventService.createEvent(
      authResult.auth,
      validationResult.data
    );

    return created({ event: newEvent });
  } catch (error) {
    console.error('Error creating event:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message.includes('Only Organizers and Administrators')) {
        return forbidden(error.message);
      }
      if (error.message.includes('Event date must be in the future')) {
        return badRequest(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to create event'
    );
  }
};
