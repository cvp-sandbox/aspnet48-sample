import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import * as path from 'path';

import { BaseStack, BaseStackProps } from './base-stack';

export interface LambdaStackProps extends BaseStackProps {
  table: dynamodb.ITable;
  userPool: cognito.IUserPool;
}

export class LambdaStack extends BaseStack {
  // Event handlers
  public readonly listEventsHandler: NodejsFunction;
  public readonly getEventHandler: NodejsFunction;
  public readonly createEventHandler: NodejsFunction;
  public readonly updateEventHandler: NodejsFunction;
  public readonly deleteEventHandler: NodejsFunction;
  public readonly myEventsHandler: NodejsFunction;

  // Registration handlers
  public readonly registerHandler: NodejsFunction;
  public readonly cancelRegistrationHandler: NodejsFunction;
  public readonly listRegistrationsHandler: NodejsFunction;
  public readonly eventRegistrationsHandler: NodejsFunction;

  // Admin handlers
  public readonly listUsersHandler: NodejsFunction;
  public readonly getUserHandler: NodejsFunction;
  public readonly addRoleHandler: NodejsFunction;
  public readonly removeRoleHandler: NodejsFunction;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);

    // Common environment variables for all Lambda functions
    const commonEnv = {
      DYNAMODB_TABLE_NAME: props.table.tableName,
      COGNITO_USER_POOL_ID: props.userPool.userPoolId,
      AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      NODE_OPTIONS: '--enable-source-maps',
    };

    // Path to backend source directory
    const backendDir = path.join(__dirname, '../../..', 'backend', 'src');

    // Helper function to create Lambda functions with consistent settings
    // Uses NodejsFunction which bundles dependencies with esbuild
    const createHandler = (
      name: string,
      entryFile: string,
      description: string
    ): NodejsFunction => {
      const functionName = this.resourceName(name.toLowerCase());

      // Create explicit log group with proper removal policy
      const logGroup = new logs.LogGroup(this, `${name}Logs`, {
        logGroupName: `/aws/lambda/${functionName}`,
        retention: logs.RetentionDays.ONE_WEEK,
        removalPolicy: this.getRemovalPolicy(),
      });

      return new NodejsFunction(this, name, {
        runtime: lambda.Runtime.NODEJS_20_X,
        entry: path.join(backendDir, entryFile),
        handler: 'handler',
        functionName,
        description,
        timeout: cdk.Duration.seconds(this.config.lambdaTimeout),
        memorySize: this.config.lambdaMemorySize,
        environment: commonEnv,
        logGroup, // Use explicit log group instead of logRetention
        tracing: lambda.Tracing.ACTIVE,
        bundling: {
          minify: true,
          sourceMap: true,
          externalModules: ['@aws-sdk/*'], // AWS SDK v3 is included in Lambda runtime
          forceDockerBundling: false, // Use local esbuild instead of Docker
        },
      });
    };

    // Event handlers
    this.listEventsHandler = createHandler(
      'ListEvents',
      'handlers/events/list.ts',
      'List all events with optional filtering and pagination'
    );

    this.getEventHandler = createHandler(
      'GetEvent',
      'handlers/events/get.ts',
      'Get details of a specific event by ID'
    );

    this.createEventHandler = createHandler(
      'CreateEvent',
      'handlers/events/create.ts',
      'Create a new event (Organizer/Admin only)'
    );

    this.updateEventHandler = createHandler(
      'UpdateEvent',
      'handlers/events/update.ts',
      'Update an existing event (Creator/Admin only)'
    );

    this.deleteEventHandler = createHandler(
      'DeleteEvent',
      'handlers/events/delete.ts',
      'Delete an event (Creator/Admin only)'
    );

    this.myEventsHandler = createHandler(
      'MyEvents',
      'handlers/events/myEvents.ts',
      'Get events created by the authenticated user'
    );

    // Registration handlers
    this.registerHandler = createHandler(
      'Register',
      'handlers/registrations/register.ts',
      'Register the authenticated user for an event'
    );

    this.cancelRegistrationHandler = createHandler(
      'CancelRegistration',
      'handlers/registrations/cancel.ts',
      'Cancel event registration for the authenticated user'
    );

    this.listRegistrationsHandler = createHandler(
      'ListRegistrations',
      'handlers/registrations/list.ts',
      'List all registrations for the authenticated user'
    );

    this.eventRegistrationsHandler = createHandler(
      'EventRegistrations',
      'handlers/registrations/eventRegistrations.ts',
      'List all registrations for a specific event (Creator/Admin only)'
    );

    // Admin handlers
    this.listUsersHandler = createHandler(
      'ListUsers',
      'handlers/admin/listUsers.ts',
      'List all users in the system (Admin only)'
    );

    this.getUserHandler = createHandler(
      'GetUser',
      'handlers/admin/getUser.ts',
      'Get details of a specific user (Admin only)'
    );

    this.addRoleHandler = createHandler(
      'AddRole',
      'handlers/admin/addRole.ts',
      'Add a role to a user (Admin only)'
    );

    this.removeRoleHandler = createHandler(
      'RemoveRole',
      'handlers/admin/removeRole.ts',
      'Remove a role from a user (Admin only)'
    );

    // Grant DynamoDB permissions to all handlers
    const allHandlers = [
      this.listEventsHandler,
      this.getEventHandler,
      this.createEventHandler,
      this.updateEventHandler,
      this.deleteEventHandler,
      this.myEventsHandler,
      this.registerHandler,
      this.cancelRegistrationHandler,
      this.listRegistrationsHandler,
      this.eventRegistrationsHandler,
      this.listUsersHandler,
      this.getUserHandler,
      this.addRoleHandler,
      this.removeRoleHandler,
    ];

    allHandlers.forEach((handler) => {
      props.table.grantReadWriteData(handler);
    });

    // Grant Cognito permissions to admin handlers
    const cognitoPolicy = new cdk.aws_iam.PolicyStatement({
      effect: cdk.aws_iam.Effect.ALLOW,
      actions: [
        'cognito-idp:AdminAddUserToGroup',
        'cognito-idp:AdminRemoveUserFromGroup',
        'cognito-idp:AdminListGroupsForUser',
        'cognito-idp:ListUsers',
        'cognito-idp:ListUsersInGroup',
        'cognito-idp:AdminGetUser',
      ],
      resources: [props.userPool.userPoolArn],
    });

    this.listUsersHandler.addToRolePolicy(cognitoPolicy);
    this.getUserHandler.addToRolePolicy(cognitoPolicy);
    this.addRoleHandler.addToRolePolicy(cognitoPolicy);
    this.removeRoleHandler.addToRolePolicy(cognitoPolicy);

    // Outputs
    this.addOutput('LambdaCount', '14', 'Total number of Lambda functions created');
  }
}
