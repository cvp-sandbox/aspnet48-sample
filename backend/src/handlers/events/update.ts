import { z } from 'zod';

import { requireAuth } from '../../middleware/auth';
import { eventService } from '../../services/eventService';
import { ApiGatewayEvent, ApiResponse, ApiError, Event } from '../../types';
import { success, badRequest, notFound, serverError, forbidden } from '../../utils/response';

const updateEventSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  eventDate: z.string().datetime().optional(),
  location: z.string().min(1).max(500).optional(),
  maxAttendees: z.number().int().min(0).optional(),
});

/**
 * PUT /events/{eventId}
 * Update an existing event
 * Only event creator or Admin can update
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

    const validationResult = updateEventSchema.safeParse(body);
    if (!validationResult.success) {
      return badRequest('Invalid request data', validationResult.error.errors);
    }

    // Check if at least one field is being updated
    if (Object.keys(validationResult.data).length === 0) {
      return badRequest('At least one field must be provided for update');
    }

    // Update event
    const updatedEvent = await eventService.updateEvent(
      authResult.auth,
      eventId,
      validationResult.data
    );

    return success({ event: updatedEvent });
  } catch (error) {
    console.error('Error updating event:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'Event not found') {
        return notFound('Event not found');
      }
      if (error.message.includes('Only the event creator or an Administrator')) {
        return forbidden(error.message);
      }
      if (error.message.includes('Event date must be in the future')) {
        return badRequest(error.message);
      }
    }

    return serverError(
      error instanceof Error ? error.message : 'Failed to update event'
    );
  }
};
