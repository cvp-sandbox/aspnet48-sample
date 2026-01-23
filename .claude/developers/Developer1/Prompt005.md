# Developer 1 - Task 2.1: API Gateway Stack

## Branch Name
`feature/api-gateway-stack`

## Context
Infrastructure foundation is complete (DynamoDB, Cognito). This task creates the API Gateway that connects the frontend to Lambda functions, using Cognito for authorization.

## Your Task
Create the API Gateway REST API with:
- Cognito authorizer for protected routes
- CORS configuration
- Route definitions for all endpoints
- Lambda integration placeholders

## Instructions

### 1. Create the branch
```bash
git fetch origin
git checkout ai-working
git pull origin ai-working
git checkout -b feature/api-gateway-stack
```

### 2. Create the API Gateway Stack
Create `infrastructure/cdk/lib/api-stack.ts`:
```typescript
import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export interface ApiStackProps extends BaseStackProps {
  userPool: cognito.IUserPool;
  table: dynamodb.ITable;
}

export class ApiStack extends BaseStack {
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // Create REST API
    this.api = new apigateway.RestApi(this, 'EventSystemApi', {
      restApiName: this.resourceName('api'),
      description: 'Event Registration System API',
      deployOptions: {
        stageName: this.config.envName,
        throttlingBurstLimit: 100,
        throttlingRateLimit: 50,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: this.getAllowedOrigins(),
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'Authorization',
          'X-Amz-Date',
          'X-Api-Key',
          'X-Amz-Security-Token',
        ],
        allowCredentials: true,
      },
    });

    // Create Cognito Authorizer
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'CognitoAuthorizer', {
      cognitoUserPools: [props.userPool],
      authorizerName: this.resourceName('authorizer'),
      identitySource: 'method.request.header.Authorization',
    });

    // Create API resources and methods
    this.createEventRoutes(props.table);
    this.createRegistrationRoutes(props.table);
    this.createAdminRoutes(props.table);

    // Outputs
    this.addOutput('ApiEndpoint', this.api.url, 'API Gateway endpoint URL');
    this.addOutput('ApiId', this.api.restApiId, 'API Gateway REST API ID');
  }

  private getAllowedOrigins(): string[] {
    const origins = ['http://localhost:3000'];
    if (this.config.domainName) {
      origins.push(`https://${this.config.domainName}`);
    }
    return origins;
  }

  private createEventRoutes(table: dynamodb.ITable): void {
    const events = this.api.root.addResource('events');

    // GET /events - List all events (authenticated)
    events.addMethod('GET', this.createMockIntegration('listEvents'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // POST /events - Create event (Organizer/Admin)
    events.addMethod('POST', this.createMockIntegration('createEvent'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /events/my-events - Get user's created events
    const myEvents = events.addResource('my-events');
    myEvents.addMethod('GET', this.createMockIntegration('myEvents'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // Event by ID routes
    const eventById = events.addResource('{eventId}');

    // GET /events/{eventId} - Get event details
    eventById.addMethod('GET', this.createMockIntegration('getEvent'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // PUT /events/{eventId} - Update event
    eventById.addMethod('PUT', this.createMockIntegration('updateEvent'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // DELETE /events/{eventId} - Delete event
    eventById.addMethod('DELETE', this.createMockIntegration('deleteEvent'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

  private createRegistrationRoutes(table: dynamodb.ITable): void {
    const events = this.api.root.getResource('events')!;
    const eventById = events.getResource('{eventId}')!;

    // POST /events/{eventId}/register - Register for event
    const register = eventById.addResource('register');
    register.addMethod('POST', this.createMockIntegration('registerForEvent'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // DELETE /events/{eventId}/register - Cancel registration
    register.addMethod('DELETE', this.createMockIntegration('cancelRegistration'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /events/{eventId}/registrations - Get event registrations (Creator/Admin)
    const registrations = eventById.addResource('registrations');
    registrations.addMethod('GET', this.createMockIntegration('getEventRegistrations'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /registrations - Get user's registrations
    const userRegistrations = this.api.root.addResource('registrations');
    userRegistrations.addMethod('GET', this.createMockIntegration('myRegistrations'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

  private createAdminRoutes(table: dynamodb.ITable): void {
    const admin = this.api.root.addResource('admin');
    const users = admin.addResource('users');

    // GET /admin/users - List all users (Admin only)
    users.addMethod('GET', this.createMockIntegration('listUsers'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    const userById = users.addResource('{userId}');

    // GET /admin/users/{userId} - Get user details
    userById.addMethod('GET', this.createMockIntegration('getUser'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // User roles management
    const roles = userById.addResource('roles');

    // POST /admin/users/{userId}/roles - Add role
    roles.addMethod('POST', this.createMockIntegration('addRole'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    const roleByName = roles.addResource('{role}');

    // DELETE /admin/users/{userId}/roles/{role} - Remove role
    roleByName.addMethod('DELETE', this.createMockIntegration('removeRole'), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

  /**
   * Create a mock integration for initial setup
   * These will be replaced with actual Lambda integrations later
   */
  private createMockIntegration(operationName: string): apigateway.MockIntegration {
    return new apigateway.MockIntegration({
      integrationResponses: [
        {
          statusCode: '200',
          responseTemplates: {
            'application/json': JSON.stringify({
              message: `${operationName} - Lambda not yet connected`,
              operation: operationName,
            }),
          },
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': "'*'",
          },
        },
      ],
      requestTemplates: {
        'application/json': '{ "statusCode": 200 }',
      },
    });
  }

  /**
   * Helper to add a Lambda integration to a method
   * Will be used when connecting actual Lambda functions
   */
  public addLambdaIntegration(
    resource: apigateway.IResource,
    method: string,
    lambdaFunction: lambda.IFunction,
    options?: apigateway.MethodOptions
  ): apigateway.Method {
    return resource.addMethod(
      method,
      new apigateway.LambdaIntegration(lambdaFunction, {
        proxy: true,
      }),
      {
        authorizer: this.authorizer,
        authorizationType: apigateway.AuthorizationType.COGNITO,
        ...options,
      }
    );
  }
}
```

### 3. Update CDK app to include API Stack
Update `infrastructure/cdk/bin/app.ts`:
```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';

import { getConfig, stackName } from '../lib/config';
import { DatabaseStack } from '../lib/database-stack';
import { AuthStack } from '../lib/auth-stack';
import { ApiStack } from '../lib/api-stack';

const app = new cdk.App();

// Get environment from context or environment variable
const environment = app.node.tryGetContext('environment') || process.env.ENVIRONMENT || 'development';
const config = getConfig(environment);

console.log(`Deploying to environment: ${config.envName}`);
console.log(`Region: ${config.region}`);

// Define environment for all stacks
const env: cdk.Environment = {
  account: config.account || process.env.CDK_DEFAULT_ACCOUNT,
  region: config.region,
};

// Tags to apply to all resources
const tags: Record<string, string> = {
  Project: 'EventRegistrationSystem',
  Environment: config.envName,
  ManagedBy: 'CDK',
};

// Apply tags to all stacks
Object.entries(tags).forEach(([key, value]) => {
  cdk.Tags.of(app).add(key, value);
});

// Database Stack
const databaseStack = new DatabaseStack(app, stackName('Database', config), {
  config,
  env,
  description: 'Event Registration System - DynamoDB Tables',
});

// Auth Stack
const authStack = new AuthStack(app, stackName('Auth', config), {
  config,
  env,
  description: 'Event Registration System - Cognito Authentication',
});

// API Stack
const apiStack = new ApiStack(app, stackName('API', config), {
  config,
  env,
  description: 'Event Registration System - API Gateway',
  userPool: authStack.userPool,
  table: databaseStack.table,
});

// Ensure proper deployment order
apiStack.addDependency(databaseStack);
apiStack.addDependency(authStack);

// Future stacks:
// - WafStack (Task 2.2) - depends on apiStack
// - FrontendStack - depends on apiStack and authStack

console.log('\n📋 Stacks to deploy:');
console.log(`  - ${stackName('Database', config)}`);
console.log(`  - ${stackName('Auth', config)}`);
console.log(`  - ${stackName('API', config)}`);
console.log('\n');

// Export for reference
export { config, env, databaseStack, authStack, apiStack };
```

### 4. Verify CDK synth works
```bash
cd infrastructure
npm run synth:dev
```

## Success Criteria
- [ ] `infrastructure/cdk/lib/api-stack.ts` - Complete API Gateway stack
- [ ] `infrastructure/cdk/bin/app.ts` - Updated with API stack
- [ ] All event routes defined (CRUD + my-events)
- [ ] All registration routes defined
- [ ] All admin routes defined
- [ ] Cognito authorizer configured
- [ ] CORS enabled
- [ ] `npm run synth:dev` generates valid CloudFormation

## When Complete
1. Commit: "feat: implement API Gateway with Cognito authorizer and route definitions"
2. Push: `git push -u origin feature/api-gateway-stack`
3. Report: "ARCHITECT TASK COMPLETED: feature/api-gateway-stack ready for review"
