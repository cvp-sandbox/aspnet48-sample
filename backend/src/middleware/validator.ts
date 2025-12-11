import { z, ZodError, ZodSchema } from 'zod';

import { ApiError, ApiResponse } from '../types';
import { badRequest } from '../utils/response';

export function validateBody<T>(
  body: string | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  if (!body) {
    return {
      success: false,
      response: badRequest('Request body is required'),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return {
      success: false,
      response: badRequest('Invalid JSON in request body'),
    };
  }

  try {
    const data = schema.parse(parsed);
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Validation failed', issues),
      };
    }
    throw err;
  }
}

export function validateQueryParams<T>(
  params: Record<string, string> | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  try {
    const data = schema.parse(params || {});
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Invalid query parameters', issues),
      };
    }
    throw err;
  }
}

export function validatePathParams<T>(
  params: Record<string, string> | null,
  schema: ZodSchema<T>
): { success: true; data: T } | { success: false; response: ApiResponse<ApiError> } {
  if (!params) {
    return {
      success: false,
      response: badRequest('Path parameters are required'),
    };
  }

  try {
    const data = schema.parse(params);
    return { success: true, data };
  } catch (err) {
    if (err instanceof ZodError) {
      const issues = err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        success: false,
        response: badRequest('Invalid path parameters', issues),
      };
    }
    throw err;
  }
}

// Common validation schemas
export const schemas = {
  eventId: z.object({
    eventId: z.string().min(1, 'Event ID is required'),
  }),

  userId: z.object({
    userId: z.string().min(1, 'User ID is required'),
  }),

  pagination: z.object({
    limit: z.coerce.number().min(1).max(100).optional().default(20),
    nextToken: z.string().optional(),
  }),

  createEvent: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().min(1, 'Description is required'),
    eventDate: z.string().datetime('Invalid date format. Use ISO 8601'),
    location: z.string().min(1, 'Location is required'),
    maxAttendees: z.number().int().min(0, 'Max attendees must be 0 or greater').default(0),
  }),

  updateEvent: z.object({
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    eventDate: z.string().datetime().optional(),
    location: z.string().min(1).optional(),
    maxAttendees: z.number().int().min(0).optional(),
  }),

  addRole: z.object({
    role: z.enum(['Admin', 'Organizer', 'User']),
  }),

  removeRole: z.object({
    userId: z.string().min(1),
    role: z.enum(['Admin', 'Organizer', 'User']),
  }),
};
