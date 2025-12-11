import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  TransactWriteCommand,
  GetCommandInput,
  PutCommandInput,
  UpdateCommandInput,
  DeleteCommandInput,
  QueryCommandInput,
  TransactWriteCommandInput,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});

export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

export const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || 'EventSystem';

// Helper functions for common operations
export async function getItem<T>(params: Omit<GetCommandInput, 'TableName'>): Promise<T | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
  return (result.Item as T) || null;
}

export async function putItem(params: Omit<PutCommandInput, 'TableName'>): Promise<void> {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function updateItem(params: Omit<UpdateCommandInput, 'TableName'>) {
  return docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function deleteItem(params: Omit<DeleteCommandInput, 'TableName'>): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
}

export async function query<T>(params: Omit<QueryCommandInput, 'TableName'>): Promise<{
  items: T[];
  lastEvaluatedKey?: Record<string, unknown>;
}> {
  const result = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      ...params,
    })
  );
  return {
    items: (result.Items as T[]) || [],
    lastEvaluatedKey: result.LastEvaluatedKey,
  };
}

export async function transactWrite(
  params: Omit<TransactWriteCommandInput, 'TableName'>
): Promise<void> {
  await docClient.send(new TransactWriteCommand(params));
}

// GSI names as constants
export const GSI1_NAME = 'GSI1'; // EventsByDate
export const GSI2_NAME = 'GSI2'; // EventsByCreator
export const GSI3_NAME = 'GSI3'; // UserByEmail
