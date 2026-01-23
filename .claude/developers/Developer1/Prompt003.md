# Developer 1 - Task 1.3: DynamoDB Table Stack

## Branch Name
`feature/dynamodb-stack`

## Context
You have completed Task 1.2 (CDK Foundation). The CDK app structure is in place with a placeholder database stack. This task implements the full DynamoDB single-table design with all required Global Secondary Indexes (GSIs).

See `docs/ARCHITECTURE.md` section 3 for the complete DynamoDB data model.

## Your Task
Implement the complete DynamoDB table with:
- Single-table design with composite PK/SK
- GSI1: EventsByDate (list all events)
- GSI2: EventsByCreator (my events)
- GSI3: UserByEmail (user lookup)
- Proper capacity and backup settings

## Instructions

### 1. Create the branch
```bash
git fetch origin
git checkout ai-working
git pull origin ai-working
git checkout -b feature/dynamodb-stack
```

### 2. Update the database-stack.ts with full implementation
Replace `infrastructure/cdk/lib/database-stack.ts` with:
```typescript
import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export class DatabaseStack extends BaseStack {
  public readonly table: dynamodb.Table;
  public readonly tableName: string;
  public readonly tableArn: string;

  constructor(scope: Construct, id: string, props: BaseStackProps) {
    super(scope, id, props);

    // Main table with single-table design
    // PK: USER#<userId> or EVENT#<eventId>
    // SK: PROFILE, METADATA, REG#<id>
    this.table = new dynamodb.Table(this, 'EventSystemTable', {
      tableName: this.resourceName('table'),
      partitionKey: {
        name: 'PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'SK',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: this.config.envName === 'prod'
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: this.config.enablePointInTimeRecovery,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      contributorInsightsEnabled: this.config.envName === 'prod',
    });

    // GSI1: EventsByDate - List all events ordered by date
    // GSI1PK = "EVENTS"
    // GSI1SK = "<eventDate>#<eventId>"
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: {
        name: 'GSI1PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI1SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI2: EventsByCreator - List events created by a user
    // GSI2PK = "USER#<userId>"
    // GSI2SK = "EVENT#<eventId>"
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI2',
      partitionKey: {
        name: 'GSI2PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI2SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI3: UserByEmail - Look up user by email
    // GSI3PK = email
    // GSI3SK = PK (USER#<userId>)
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI3',
      partitionKey: {
        name: 'GSI3PK',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'GSI3SK',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.KEYS_ONLY,
    });

    // Store for reference
    this.tableName = this.table.tableName;
    this.tableArn = this.table.tableArn;

    // Outputs
    this.addOutput('TableName', this.table.tableName, 'DynamoDB table name');
    this.addOutput('TableArn', this.table.tableArn, 'DynamoDB table ARN');
    this.addOutput('GSI1Name', 'GSI1', 'Events by date index');
    this.addOutput('GSI2Name', 'GSI2', 'Events by creator index');
    this.addOutput('GSI3Name', 'GSI3', 'User by email index');
  }

  /**
   * Grant read access to the table and all indexes
   */
  public grantReadData(grantee: cdk.aws_iam.IGrantable): cdk.aws_iam.Grant {
    return this.table.grantReadData(grantee);
  }

  /**
   * Grant read/write access to the table and all indexes
   */
  public grantReadWriteData(grantee: cdk.aws_iam.IGrantable): cdk.aws_iam.Grant {
    return this.table.grantReadWriteData(grantee);
  }
}
```

### 3. Create a constants file for DynamoDB keys
Create `infrastructure/cdk/lib/constants.ts`:
```typescript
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
```

### 4. Verify CDK synth works
```bash
cd infrastructure
npm run synth:dev
```

Check that the CloudFormation template in `cdk.out/` includes:
- Table with PK/SK
- Three GSIs (GSI1, GSI2, GSI3)
- Proper attributes

## Success Criteria
- [ ] `infrastructure/cdk/lib/database-stack.ts` - Full DynamoDB implementation
- [ ] `infrastructure/cdk/lib/constants.ts` - Key prefixes and GSI names
- [ ] GSI1 for listing events by date
- [ ] GSI2 for listing events by creator
- [ ] GSI3 for user email lookup
- [ ] `npm run synth:dev` generates valid CloudFormation
- [ ] No TypeScript compilation errors

## When Complete
1. Commit all changes with message: "feat: implement DynamoDB single-table design with GSIs"
2. Push to origin: `git push -u origin feature/dynamodb-stack`
3. Report back: "ARCHITECT TASK COMPLETED: feature/dynamodb-stack ready for review"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
