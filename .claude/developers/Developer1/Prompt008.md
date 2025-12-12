# Task: Lambda Stack - Event and Registration Handlers

## Context
You are Developer1 working on the Event Registration System deployment. The API Gateway currently uses mock integrations. We need to create Lambda functions and wire them to the API routes.

## Prerequisites
- All Lambda handlers are compiled in `backend/dist/handlers/`
- API Gateway routes are defined in ApiStack
- CDK infrastructure is ready for synthesis

## Your Task
Create a new LambdaStack that defines all Event and Registration Lambda functions, then update ApiStack to use real Lambda integrations instead of mocks.

## Branch
Create and work on branch: `feature/lambda-stack`

## Files to Create/Modify

### 1. Create Lambda Stack (`infrastructure/cdk/lib/lambda-stack.ts`)

```typescript
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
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

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);

    const { table, userPool, config } = props;

    // Common Lambda configuration
    const commonProps: Partial<lambda.FunctionProps> = {
      runtime: lambda.Runtime.NODEJS_20_X,
      memorySize: config.lambda.memorySize,
      timeout: cdk.Duration.seconds(config.lambda.timeoutSeconds),
      environment: {
        DYNAMODB_TABLE_NAME: table.tableName,
        COGNITO_USER_POOL_ID: userPool.userPoolId,
        NODE_OPTIONS: '--enable-source-maps',
      },
    };

    // Helper to create Lambda function
    const createHandler = (name: string, handler: string): lambda.Function => {
      const fn = new lambda.Function(this, name, {
        ...commonProps,
        functionName: this.resourceName(name),
        code: lambda.Code.fromAsset('../../backend/dist'),
        handler: handler,
      });

      // Grant DynamoDB access
      table.grantReadWriteData(fn);

      return fn;
    };

    // Event handlers
    this.listEventsHandler = createHandler('ListEvents', 'handlers/events/list.handler');
    this.getEventHandler = createHandler('GetEvent', 'handlers/events/get.handler');
    this.createEventHandler = createHandler('CreateEvent', 'handlers/events/create.handler');
    this.updateEventHandler = createHandler('UpdateEvent', 'handlers/events/update.handler');
    this.deleteEventHandler = createHandler('DeleteEvent', 'handlers/events/delete.handler');
    this.myEventsHandler = createHandler('MyEvents', 'handlers/events/myEvents.handler');

    // Registration handlers
    this.registerHandler = createHandler('Register', 'handlers/registrations/register.handler');
    this.cancelRegistrationHandler = createHandler('CancelRegistration', 'handlers/registrations/cancel.handler');
    this.listRegistrationsHandler = createHandler('ListRegistrations', 'handlers/registrations/list.handler');
    this.eventRegistrationsHandler = createHandler('EventRegistrations', 'handlers/registrations/eventRegistrations.handler');
  }
}
```

### 2. Update CDK App (`infrastructure/cdk/bin/app.ts`)

Add LambdaStack between AuthStack and ApiStack:

```typescript
import { LambdaStack } from '../lib/lambda-stack';

// ... existing stacks ...

// Lambda Stack (depends on Database and Auth)
const lambdaStack = new LambdaStack(app, stackName('Lambda', config), {
  config,
  env,
  description: 'Event Registration System - Lambda Functions',
  table: databaseStack.table,
  userPool: authStack.userPool,
});
lambdaStack.addDependency(databaseStack);
lambdaStack.addDependency(authStack);

// Update ApiStack to receive Lambda functions
const apiStack = new ApiStack(app, stackName('API', config), {
  config,
  env,
  description: 'Event Registration System - API Gateway',
  userPool: authStack.userPool,
  table: databaseStack.table,
  lambdaFunctions: {
    listEvents: lambdaStack.listEventsHandler,
    getEvent: lambdaStack.getEventHandler,
    createEvent: lambdaStack.createEventHandler,
    updateEvent: lambdaStack.updateEventHandler,
    deleteEvent: lambdaStack.deleteEventHandler,
    myEvents: lambdaStack.myEventsHandler,
    register: lambdaStack.registerHandler,
    cancelRegistration: lambdaStack.cancelRegistrationHandler,
    listRegistrations: lambdaStack.listRegistrationsHandler,
    eventRegistrations: lambdaStack.eventRegistrationsHandler,
  },
});
apiStack.addDependency(lambdaStack);
```

### 3. Update ApiStack Props (`infrastructure/cdk/lib/api-stack.ts`)

Update the props interface and replace mock integrations with Lambda:

```typescript
export interface LambdaFunctions {
  listEvents: lambda.IFunction;
  getEvent: lambda.IFunction;
  createEvent: lambda.IFunction;
  updateEvent: lambda.IFunction;
  deleteEvent: lambda.IFunction;
  myEvents: lambda.IFunction;
  register: lambda.IFunction;
  cancelRegistration: lambda.IFunction;
  listRegistrations: lambda.IFunction;
  eventRegistrations: lambda.IFunction;
}

export interface ApiStackProps extends BaseStackProps {
  userPool: cognito.IUserPool;
  table: dynamodb.ITable;
  lambdaFunctions: LambdaFunctions;
}
```

Then replace the mock integrations in `addEventRoutes()` and `addRegistrationRoutes()`:

```typescript
// Instead of:
// eventsResource.addMethod('GET', this.createMockIntegration('listEvents'), { ... });

// Use:
eventsResource.addMethod('GET', new apigateway.LambdaIntegration(props.lambdaFunctions.listEvents), {
  authorizer: this.authorizer,
  authorizationType: apigateway.AuthorizationType.COGNITO,
});
```

### 4. Export Lambda Stack

Update `infrastructure/cdk/lib/index.ts`:
```typescript
export * from './lambda-stack';
```

## Technical Requirements

### Lambda Configuration
- Runtime: Node.js 20.x
- Memory: From config (256MB for dev)
- Timeout: From config (30s for dev)
- Code: `../../backend/dist` (relative to cdk directory)

### Environment Variables for Lambdas
```
DYNAMODB_TABLE_NAME: table name from DatabaseStack
COGNITO_USER_POOL_ID: user pool ID from AuthStack
NODE_OPTIONS: --enable-source-maps
```

### IAM Permissions
- All handlers need DynamoDB read/write access
- Use `table.grantReadWriteData(fn)` for each function

## Success Criteria
1. LambdaStack creates all 10 event/registration handlers
2. ApiStack updated to accept Lambda functions as props
3. Event routes use Lambda integration instead of mock
4. Registration routes use Lambda integration instead of mock
5. CDK synthesizes successfully: `npm run synth:dev`
6. TypeScript compiles without errors

## Testing Your Work
```bash
cd infrastructure/cdk
npm run build
npm run synth:dev
# Verify CloudFormation output contains Lambda functions
```

## Deliverables
1. Commit your changes with message: `feat: create Lambda stack for event and registration handlers`
2. Push to `feature/lambda-stack` branch
3. Create Pull Request to `ai-working` branch

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
