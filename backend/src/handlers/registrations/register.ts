import { APIGatewayProxyHandler } from 'aws-lambda';

import { requireAuth } from '../../middleware/auth';
import { withErrorHandler } from '../../middleware/errorHandler';
import { schemas, validatePathParams } from '../../middleware/validator';
import { registrationService } from '../../services/registrationService';
import { ApiGatewayEvent } from '../../types';
import { conflict, notFound, success } from '../../utils/response';

const registerHandler: APIGatewayProxyHandler = async (event) => {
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
    // Register user for event
    await registrationService.register(auth.userId, auth.email, eventId);

    return success({
      message: 'You have successfully registered for this event.',
    });
  } catch (error) {
    const errorMessage = (error as Error).message;

    // Handle specific business rule errors
    if (errorMessage.includes('already registered')) {
      return conflict('You are already registered for this event.');
    }

    if (errorMessage.includes('full capacity')) {
      return conflict('This event is already at full capacity.');
    }

    if (errorMessage.includes('not found')) {
      return notFound('Event not found');
    }

    // Re-throw unexpected errors for error handler
    throw error;
  }
};

export const handler = withErrorHandler(registerHandler);
