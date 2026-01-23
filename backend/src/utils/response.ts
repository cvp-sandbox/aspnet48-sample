import { ApiResponse, ApiError, PaginatedResponse } from '../types';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Content-Type': 'application/json',
};

export function success<T>(data: T, statusCode = 200): ApiResponse<T> {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(data),
  };
}

export function created<T>(data: T): ApiResponse<T> {
  return success(data, 201);
}

export function noContent(): ApiResponse<void> {
  return {
    statusCode: 204,
    headers: CORS_HEADERS,
    body: '',
  };
}

export function paginated<T>(
  items: T[],
  nextToken?: string,
  count?: number
): ApiResponse<PaginatedResponse<T>> {
  return success({
    items,
    nextToken,
    count: count ?? items.length,
  });
}

export function error(message: string, statusCode = 500, details?: unknown): ApiResponse<ApiError> {
  const errorBody: ApiError = {
    error: message,
  };

  if (details !== undefined) {
    errorBody.details = details;
  }

  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(errorBody),
  };
}

export function badRequest(message: string, details?: unknown): ApiResponse<ApiError> {
  return error(message, 400, details);
}

export function unauthorized(message = 'Unauthorized'): ApiResponse<ApiError> {
  return error(message, 401);
}

export function forbidden(message = 'Forbidden'): ApiResponse<ApiError> {
  return error(message, 403);
}

export function notFound(message = 'Not found'): ApiResponse<ApiError> {
  return error(message, 404);
}

export function conflict(message: string): ApiResponse<ApiError> {
  return error(message, 409);
}

export function serverError(message = 'Internal server error'): ApiResponse<ApiError> {
  return error(message, 500);
}
