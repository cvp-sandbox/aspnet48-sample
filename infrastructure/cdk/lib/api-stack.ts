import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export interface LambdaFunctions {
  // Event handlers
  listEvents: lambda.IFunction;
  getEvent: lambda.IFunction;
  createEvent: lambda.IFunction;
  updateEvent: lambda.IFunction;
  deleteEvent: lambda.IFunction;
  myEvents: lambda.IFunction;

  // Registration handlers
  register: lambda.IFunction;
  cancelRegistration: lambda.IFunction;
  listRegistrations: lambda.IFunction;
  eventRegistrations: lambda.IFunction;

  // Admin handlers
  listUsers: lambda.IFunction;
  getUser: lambda.IFunction;
  addRole: lambda.IFunction;
  removeRole: lambda.IFunction;
}

export interface ApiStackProps extends BaseStackProps {
  userPool: cognito.IUserPool;
  table: dynamodb.ITable;
  lambdaFunctions: LambdaFunctions;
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
    this.createEventRoutes(props.lambdaFunctions);
    this.createRegistrationRoutes(props.lambdaFunctions);
    this.createAdminRoutes(props.lambdaFunctions);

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

  private createEventRoutes(lambdaFunctions: LambdaFunctions): void {
    const events = this.api.root.addResource('events');

    // GET /events - List all events (authenticated)
    events.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.listEvents), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // POST /events - Create event (Organizer/Admin)
    events.addMethod('POST', new apigateway.LambdaIntegration(lambdaFunctions.createEvent), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /events/my-events - Get user's created events
    const myEvents = events.addResource('my-events');
    myEvents.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.myEvents), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // Event by ID routes
    const eventById = events.addResource('{eventId}');

    // GET /events/{eventId} - Get event details
    eventById.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.getEvent), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // PUT /events/{eventId} - Update event
    eventById.addMethod('PUT', new apigateway.LambdaIntegration(lambdaFunctions.updateEvent), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // DELETE /events/{eventId} - Delete event
    eventById.addMethod('DELETE', new apigateway.LambdaIntegration(lambdaFunctions.deleteEvent), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

  private createRegistrationRoutes(lambdaFunctions: LambdaFunctions): void {
    const events = this.api.root.getResource('events')!;
    const eventById = events.getResource('{eventId}')!;

    // POST /events/{eventId}/register - Register for event
    const register = eventById.addResource('register');
    register.addMethod('POST', new apigateway.LambdaIntegration(lambdaFunctions.register), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // DELETE /events/{eventId}/register - Cancel registration
    register.addMethod('DELETE', new apigateway.LambdaIntegration(lambdaFunctions.cancelRegistration), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /events/{eventId}/registrations - Get event registrations (Creator/Admin)
    const registrations = eventById.addResource('registrations');
    registrations.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.eventRegistrations), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // GET /registrations - Get user's registrations
    const userRegistrations = this.api.root.addResource('registrations');
    userRegistrations.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.listRegistrations), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

  private createAdminRoutes(lambdaFunctions: LambdaFunctions): void {
    const admin = this.api.root.addResource('admin');
    const users = admin.addResource('users');

    // GET /admin/users - List all users (Admin only)
    users.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.listUsers), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    const userById = users.addResource('{userId}');

    // GET /admin/users/{userId} - Get user details
    userById.addMethod('GET', new apigateway.LambdaIntegration(lambdaFunctions.getUser), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // User roles management
    const roles = userById.addResource('roles');

    // POST /admin/users/{userId}/roles - Add role
    roles.addMethod('POST', new apigateway.LambdaIntegration(lambdaFunctions.addRole), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    const roleByName = roles.addResource('{role}');

    // DELETE /admin/users/{userId}/roles/{role} - Remove role
    roleByName.addMethod('DELETE', new apigateway.LambdaIntegration(lambdaFunctions.removeRole), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
  }

}
