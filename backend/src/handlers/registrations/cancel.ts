import { APIGatewayProxyHandler } from 'aws-lambda';

import { requireAuth } from '../../middleware/auth';
import { withErrorHandler } from '../../middleware/errorHandler';
import { schemas, validatePathParams } from '../../middleware/validator';
import { registrationService } from '../../services/registrationService';
import { ApiGatewayEvent } from '../../types';
import { badRequest, notFound, success } from '../../utils/response';

const cancelHandler: APIGatewayProxyHandler = async (event) => {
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
    // Cancel registration
    await registrationService.cancelRegistration(auth.userId, eventId);

    return success({
      message: 'Your registration has been cancelled.',
    });
  } catch (error) {
    const errorMessage = (error as Error).message;

    // Handle specific business rule errors
    if (errorMessage.includes('not registered')) {
      return badRequest('You are not registered for this event.');
    }

    if (errorMessage.includes('not found')) {
      return notFound('Event not found');
    }

    // Re-throw unexpected errors for error handler
    throw error;
  }
};

export const handler = withErrorHandler(cancelHandler);
