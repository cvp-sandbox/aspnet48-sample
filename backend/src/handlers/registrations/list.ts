import { APIGatewayProxyHandler } from 'aws-lambda';

import { requireAuth } from '../../middleware/auth';
import { withErrorHandler } from '../../middleware/errorHandler';
import { registrationService } from '../../services/registrationService';
import { ApiGatewayEvent } from '../../types';
import { success } from '../../utils/response';

const listHandler: APIGatewayProxyHandler = async (event) => {
  // Validate auth
  const authResult = requireAuth(event as ApiGatewayEvent);
  if (!authResult.success) {
    return authResult.response;
  }

  const { auth } = authResult;

  // Get user's registrations with event details
  const registrations = await registrationService.getMyRegistrations(auth.userId);

  return success({
    items: registrations,
    nextToken: undefined,
    count: registrations.length,
  });
};

export const handler = withErrorHandler(listHandler);
