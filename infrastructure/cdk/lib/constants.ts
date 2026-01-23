/**
 * DynamoDB key prefixes and constants
 * These must match the backend implementation
 */

// Partition key prefixes
export const PK_PREFIX = {
  USER: 'USER#',
  EVENT: 'EVENT#',
} as const;

// Sort key patterns
export const SK_PATTERN = {
  PROFILE: 'PROFILE',
  METADATA: 'METADATA',
  REGISTRATION: 'REG#',
} as const;

// GSI names
export const GSI = {
  EVENTS_BY_DATE: 'GSI1',
  EVENTS_BY_CREATOR: 'GSI2',
  USER_BY_EMAIL: 'GSI3',
} as const;

// GSI1 (Events by Date) key
export const GSI1_PK_VALUE = 'EVENTS';

/**
 * Helper to create a composite key
 */
export function compositeKey(prefix: string, id: string): string {
  return `${prefix}${id}`;
}
