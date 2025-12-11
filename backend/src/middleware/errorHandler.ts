import { APIGatewayProxyHandler, APIGatewayProxyResult } from 'aws-lambda';

import { serverError } from '../utils/response';

export function withErrorHandler(
  handler: APIGatewayProxyHandler
): APIGatewayProxyHandler {
  return async (event, context, callback) => {
    try {
      const result = await handler(event, context, callback);
      return result as APIGatewayProxyResult;
    } catch (err) {
      console.error('Unhandled error:', err);

      // Log additional context for debugging
      console.error('Event:', JSON.stringify(event, null, 2));

      const errorMessage =
        process.env.NODE_ENV === 'development'
          ? (err as Error).message
          : 'Internal server error';

      return serverError(errorMessage);
    }
  };
}
