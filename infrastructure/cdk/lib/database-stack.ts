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
      removalPolicy: this.getRemovalPolicy(),
      pointInTimeRecovery: this.config.enablePointInTimeRecovery,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      contributorInsightsEnabled: !this.config.enableCleanupOnDestroy, // Only for production
      // Enable deletion protection for production
      deletionProtection: !this.config.enableCleanupOnDestroy,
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
