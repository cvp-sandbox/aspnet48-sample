import { Registration, RegistrationRecord, UserRegistrationRecord } from '../types';
import { getItem, query, TABLE_NAME, transactWrite } from '../utils/dynamodb';

const EVENT_PREFIX = 'EVENT#';
const USER_PREFIX = 'USER#';
const REG_PREFIX = 'REG#';
const METADATA_SK = 'METADATA';

export const registrationRepository = {
  /**
   * Create registration with atomic transaction
   * Creates both USER#/REG# and EVENT#/REG# records and increments registration count
   */
  async createRegistration(eventId: string, userId: string, userEmail: string): Promise<Registration> {
    const now = new Date().toISOString();

    const userReg: UserRegistrationRecord = {
      PK: `${USER_PREFIX}${userId}`,
      SK: `${REG_PREFIX}${eventId}`,
      eventId,
      userId,
      registrationDate: now,
    };

    const eventReg: RegistrationRecord = {
      PK: `${EVENT_PREFIX}${eventId}`,
      SK: `${REG_PREFIX}${userId}`,
      eventId,
      userId,
      userEmail,
      registrationDate: now,
    };

    // Use transaction to atomically:
    // 1. Create user registration record
    // 2. Create event registration record
    // 3. Increment event registration count
    await transactWrite({
      TransactItems: [
        {
          Put: {
            TableName: TABLE_NAME,
            Item: userReg,
            ConditionExpression: 'attribute_not_exists(PK)',
          },
        },
        {
          Put: {
            TableName: TABLE_NAME,
            Item: eventReg,
          },
        },
        {
          Update: {
            TableName: TABLE_NAME,
            Key: {
              PK: `${EVENT_PREFIX}${eventId}`,
              SK: METADATA_SK,
            },
            UpdateExpression: 'SET registrationCount = registrationCount + :inc',
            ExpressionAttributeValues: {
              ':inc': 1,
            },
          },
        },
      ],
    });

    return {
      eventId,
      userId,
      userEmail,
      registrationDate: now,
    };
  },

  /**
   * Delete registration with atomic transaction
   * Removes both USER#/REG# and EVENT#/REG# records and decrements registration count
   */
  async deleteRegistration(eventId: string, userId: string): Promise<void> {
    await transactWrite({
      TransactItems: [
        {
          Delete: {
            TableName: TABLE_NAME,
            Key: {
              PK: `${USER_PREFIX}${userId}`,
              SK: `${REG_PREFIX}${eventId}`,
            },
          },
        },
        {
          Delete: {
            TableName: TABLE_NAME,
            Key: {
              PK: `${EVENT_PREFIX}${eventId}`,
              SK: `${REG_PREFIX}${userId}`,
            },
          },
        },
        {
          Update: {
            TableName: TABLE_NAME,
            Key: {
              PK: `${EVENT_PREFIX}${eventId}`,
              SK: METADATA_SK,
            },
            UpdateExpression: 'SET registrationCount = registrationCount - :dec',
            ConditionExpression: 'registrationCount > :zero',
            ExpressionAttributeValues: {
              ':dec': 1,
              ':zero': 0,
            },
          },
        },
      ],
    });
  },

  /**
   * Get specific registration
   */
  async getRegistration(eventId: string, userId: string): Promise<Registration | null> {
    const record = await getItem<RegistrationRecord>({
      Key: {
        PK: `${EVENT_PREFIX}${eventId}`,
        SK: `${REG_PREFIX}${userId}`,
      },
    });

    if (!record) {
      return null;
    }

    return {
      eventId: record.eventId,
      userId: record.userId,
      userEmail: record.userEmail,
      registrationDate: record.registrationDate,
    };
  },

  /**
   * Get all registrations for an event
   */
  async getEventRegistrations(eventId: string): Promise<Registration[]> {
    const result = await query<RegistrationRecord>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `${EVENT_PREFIX}${eventId}`,
        ':sk': REG_PREFIX,
      },
    });

    return result.items.map((record) => ({
      eventId: record.eventId,
      userId: record.userId,
      userEmail: record.userEmail,
      registrationDate: record.registrationDate,
    }));
  },

  /**
   * Get all registrations for a user
   */
  async getUserRegistrations(userId: string): Promise<Registration[]> {
    const result = await query<UserRegistrationRecord>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `${USER_PREFIX}${userId}`,
        ':sk': REG_PREFIX,
      },
    });

    return result.items.map((record) => ({
      eventId: record.eventId,
      userId: record.userId,
      registrationDate: record.registrationDate,
    }));
  },

  /**
   * Check if user is registered for an event
   */
  async isUserRegistered(eventId: string, userId: string): Promise<boolean> {
    const registration = await this.getRegistration(eventId, userId);
    return registration !== null;
  },
};
