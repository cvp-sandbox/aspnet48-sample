import { APIGatewayProxyHandler } from 'aws-lambda';

import { isAdmin, requireAuth } from '../../middleware/auth';
import { withErrorHandler } from '../../middleware/errorHandler';
import { schemas, validatePathParams } from '../../middleware/validator';
import { registrationService } from '../../services/registrationService';
import { ApiGatewayEvent } from '../../types';
import { forbidden, notFound, success } from '../../utils/response';

const eventRegistrationsHandler: APIGatewayProxyHandler = async (event) => {
  // Validate auth
  const authResult = requireAuth(event as ApiGatewayEvent);
  if (!authResult.success) {
    return authResult.response;
  }

  const { auth } = authResult;

  // Validate path parameters
  const paramsResult = validatePathParams(
    event.pathParameters as Record<string, string> | null,
    schemas.eventId
  );
  if (!paramsResult.success) {
    return paramsResult.response;
  }

  const { eventId } = paramsResult.data;

  try {
    // Get event registrations (service checks authorization)
    const registrations = await registrationService.getEventRegistrations(
      auth.userId,
      eventId,
      isAdmin(auth)
    );

    return success({
      registrations,
      count: registrations.length,
    });
  } catch (error) {
    const errorMessage = (error as Error).message;

    // Handle specific business rule errors
    if (errorMessage.includes('permission')) {
      return forbidden('You do not have permission to view registrations for this event.');
    }

    if (errorMessage.includes('not found')) {
      return notFound('Event not found');
    }

    // Re-throw unexpected errors for error handler
    throw error;
  }
};

export const handler = withErrorHandler(eventRegistrationsHandler);
