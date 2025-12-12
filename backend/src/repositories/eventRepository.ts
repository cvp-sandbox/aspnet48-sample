import { Event, EventRecord } from '../types';
import { deleteItem, getItem, GSI1_NAME, GSI2_NAME, putItem, query, updateItem } from '../utils/dynamodb';
import { generateEventId } from '../utils/id';

const PK_PREFIX = 'EVENT#';
const SK_METADATA = 'METADATA';
const GSI1_PK = 'EVENTS';
const USER_PREFIX = 'USER#';

export interface CreateEventInput {
  name: string;
  description?: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
  createdBy: string;
}

export interface UpdateEventInput {
  name?: string;
  description?: string;
  eventDate?: string;
  location?: string;
  maxAttendees?: number;
}

export const eventRepository = {
  /**
   * Get event by ID
   */
  async getEventById(eventId: string): Promise<Event | null> {
    const record = await getItem<EventRecord>({
      Key: {
        PK: `${PK_PREFIX}${eventId}`,
        SK: SK_METADATA,
      },
    });

    if (!record) {
      return null;
    }

    return this.mapRecordToEvent(record);
  },

  /**
   * Create new event
   */
  async createEvent(input: CreateEventInput): Promise<Event> {
    const eventId = generateEventId();
    const now = new Date().toISOString();

    const record: EventRecord = {
      PK: `${PK_PREFIX}${eventId}`,
      SK: SK_METADATA,
      eventId,
      name: input.name,
      description: input.description,
      eventDate: input.eventDate,
      location: input.location,
      maxAttendees: input.maxAttendees,
      createdBy: input.createdBy,
      createdAt: now,
      registrationCount: 0,
      GSI1PK: GSI1_PK,
      GSI1SK: `${input.eventDate}#${eventId}`,
      GSI2PK: `${USER_PREFIX}${input.createdBy}`,
      GSI2SK: `${PK_PREFIX}${eventId}`,
    };

    await putItem({ Item: record });
    return this.mapRecordToEvent(record);
  },

  /**
   * Update event
   */
  async updateEvent(eventId: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.getEventById(eventId);
    if (!existing) {
      throw new Error('Event not found');
    }

    const now = new Date().toISOString();
    const updatedEventDate = input.eventDate || existing.eventDate;

    const record: EventRecord = {
      PK: `${PK_PREFIX}${eventId}`,
      SK: SK_METADATA,
      eventId,
      name: input.name ?? existing.name,
      description: input.description ?? existing.description,
      eventDate: updatedEventDate,
      location: input.location ?? existing.location,
      maxAttendees: input.maxAttendees ?? existing.maxAttendees,
      createdBy: existing.createdBy,
      createdAt: existing.createdAt,
      updatedAt: now,
      registrationCount: existing.registrationCount,
      GSI1PK: GSI1_PK,
      GSI1SK: `${updatedEventDate}#${eventId}`,
      GSI2PK: `${USER_PREFIX}${existing.createdBy}`,
      GSI2SK: `${PK_PREFIX}${eventId}`,
    };

    await putItem({ Item: record });
    return this.mapRecordToEvent(record);
  },

  /**
   * Delete event
   */
  async deleteEvent(eventId: string): Promise<void> {
    await deleteItem({
      Key: {
        PK: `${PK_PREFIX}${eventId}`,
        SK: SK_METADATA,
      },
    });
  },

  /**
   * List all events sorted by date
   */
  async listEvents(limit?: number): Promise<Event[]> {
    const result = await query<EventRecord>({
      IndexName: GSI1_NAME,
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': GSI1_PK,
      },
      Limit: limit,
      ScanIndexForward: true, // Sort by date ascending
    });

    return result.items.map((record) => this.mapRecordToEvent(record));
  },

  /**
   * List events created by user
   */
  async listEventsByCreator(userId: string): Promise<Event[]> {
    const result = await query<EventRecord>({
      IndexName: GSI2_NAME,
      KeyConditionExpression: 'GSI2PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `${USER_PREFIX}${userId}`,
      },
    });

    return result.items.map((record) => this.mapRecordToEvent(record));
  },

  /**
   * Increment registration count
   */
  async incrementRegistrationCount(eventId: string): Promise<void> {
    await updateItem({
      Key: {
        PK: `${PK_PREFIX}${eventId}`,
        SK: SK_METADATA,
      },
      UpdateExpression: 'SET registrationCount = registrationCount + :inc',
      ExpressionAttributeValues: {
        ':inc': 1,
      },
    });
  },

  /**
   * Decrement registration count
   */
  async decrementRegistrationCount(eventId: string): Promise<void> {
    await updateItem({
      Key: {
        PK: `${PK_PREFIX}${eventId}`,
        SK: SK_METADATA,
      },
      UpdateExpression: 'SET registrationCount = registrationCount - :dec',
      ConditionExpression: 'registrationCount > :zero',
      ExpressionAttributeValues: {
        ':dec': 1,
        ':zero': 0,
      },
    });
  },

  /**
   * Map DynamoDB record to Event type
   */
  mapRecordToEvent(record: EventRecord): Event {
    return {
      eventId: record.eventId,
      name: record.name,
      description: record.description,
      eventDate: record.eventDate,
      location: record.location,
      maxAttendees: record.maxAttendees,
      createdBy: record.createdBy,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      registrationCount: record.registrationCount,
    };
  },
};
