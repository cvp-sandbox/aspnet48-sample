import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export class DatabaseStack extends BaseStack {
  public readonly table: dynamodb.Table;

  constructor(scope: Construct, id: string, props: BaseStackProps) {
    super(scope, id, props);

    // DynamoDB table will be fully implemented in Task 1.3
    // This is a placeholder to verify the CDK structure works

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
    });

    // Outputs
    this.addOutput('TableName', this.table.tableName, 'DynamoDB table name');
    this.addOutput('TableArn', this.table.tableArn, 'DynamoDB table ARN');
  }
}
