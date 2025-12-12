import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export interface LambdaStackProps extends BaseStackProps {
  table: dynamodb.ITable;
  userPool: cognito.IUserPool;
}

export class LambdaStack extends BaseStack {
  // Event handlers
  public readonly listEventsHandler: lambda.Function;
  public readonly getEventHandler: lambda.Function;
  public readonly createEventHandler: lambda.Function;
  public readonly updateEventHandler: lambda.Function;
  public readonly deleteEventHandler: lambda.Function;
  public readonly myEventsHandler: lambda.Function;

  // Registration handlers
  public readonly registerHandler: lambda.Function;
  public readonly cancelRegistrationHandler: lambda.Function;
  public readonly listRegistrationsHandler: lambda.Function;
  public readonly eventRegistrationsHandler: lambda.Function;

  // Admin handlers
  public readonly listUsersHandler: lambda.Function;
  public readonly getUserHandler: lambda.Function;
  public readonly addRoleHandler: lambda.Function;
  public readonly removeRoleHandler: lambda.Function;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);

    // Common environment variables for all Lambda functions
    const commonEnv = {
      DYNAMODB_TABLE_NAME: props.table.tableName,
      COGNITO_USER_POOL_ID: props.userPool.userPoolId,
      AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      NODE_OPTIONS: '--enable-source-maps',
    };

    // Helper function to create Lambda functions with consistent settings
    const createHandler = (
      name: string,
      handlerPath: string,
      description: string
    ): lambda.Function => {
      return new lambda.Function(this, name, {
        runtime: lambda.Runtime.NODEJS_20_X,
        handler: handlerPath,
        code: lambda.Code.fromAsset('../backend/dist'),
        functionName: this.resourceName(name.toLowerCase()),
        description,
        timeout: cdk.Duration.seconds(30),
        memorySize: 256,
        environment: commonEnv,
        logRetention: logs.RetentionDays.ONE_WEEK,
        tracing: lambda.Tracing.ACTIVE,
      });
    };

    // Event handlers
    this.listEventsHandler = createHandler(
      'ListEvents',
      'handlers/events/list.handler',
      'List all events with optional filtering and pagination'
    );

    this.getEventHandler = createHandler(
      'GetEvent',
      'handlers/events/get.handler',
      'Get details of a specific event by ID'
    );

    this.createEventHandler = createHandler(
      'CreateEvent',
      'handlers/events/create.handler',
      'Create a new event (Organizer/Admin only)'
    );

    this.updateEventHandler = createHandler(
      'UpdateEvent',
      'handlers/events/update.handler',
      'Update an existing event (Creator/Admin only)'
    );

    this.deleteEventHandler = createHandler(
      'DeleteEvent',
      'handlers/events/delete.handler',
      'Delete an event (Creator/Admin only)'
    );

    this.myEventsHandler = createHandler(
      'MyEvents',
      'handlers/events/myEvents.handler',
      'Get events created by the authenticated user'
    );

    // Registration handlers
    this.registerHandler = createHandler(
      'Register',
      'handlers/registrations/register.handler',
      'Register the authenticated user for an event'
    );

    this.cancelRegistrationHandler = createHandler(
      'CancelRegistration',
      'handlers/registrations/cancel.handler',
      'Cancel event registration for the authenticated user'
    );

    this.listRegistrationsHandler = createHandler(
      'ListRegistrations',
      'handlers/registrations/list.handler',
      'List all registrations for the authenticated user'
    );

    this.eventRegistrationsHandler = createHandler(
      'EventRegistrations',
      'handlers/registrations/eventRegistrations.handler',
      'List all registrations for a specific event (Creator/Admin only)'
    );

    // Admin handlers
    this.listUsersHandler = createHandler(
      'ListUsers',
      'handlers/admin/listUsers.handler',
      'List all users in the system (Admin only)'
    );

    this.getUserHandler = createHandler(
      'GetUser',
      'handlers/admin/getUser.handler',
      'Get details of a specific user (Admin only)'
    );

    this.addRoleHandler = createHandler(
      'AddRole',
      'handlers/admin/addRole.handler',
      'Add a role to a user (Admin only)'
    );

    this.removeRoleHandler = createHandler(
      'RemoveRole',
      'handlers/admin/removeRole.handler',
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
