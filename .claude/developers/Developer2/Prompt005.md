# Task: Admin Lambda Functions + Complete API Wiring

## Context
You are Developer2 working on the Event Registration System deployment. Developer1 is creating the Lambda stack for event/registration handlers. You will add the admin handlers and ensure all API routes are properly wired.

## Prerequisites
- Admin Lambda handlers are compiled in `backend/dist/handlers/admin/`
- ApiStack has admin routes defined
- Developer1 is creating the base LambdaStack

## Your Task
Extend the Lambda stack with admin handlers and complete the API Gateway wiring for admin routes.

## Branch
Create and work on branch: `feature/admin-lambda-wiring`

**IMPORTANT**: Wait for Developer1's PR to be merged before starting, OR coordinate to work on the same branch.

## Files to Modify

### 1. Extend Lambda Stack (`infrastructure/cdk/lib/lambda-stack.ts`)

Add admin handlers to the LambdaStack (after Developer1's PR is merged):

```typescript
// Add to class properties
public readonly listUsersHandler: lambda.Function;
public readonly getUserHandler: lambda.Function;
public readonly addRoleHandler: lambda.Function;
public readonly removeRoleHandler: lambda.Function;

// Add in constructor, after registration handlers
// Admin handlers (need Cognito permissions)
this.listUsersHandler = createHandler('ListUsers', 'handlers/admin/listUsers.handler');
this.getUserHandler = createHandler('GetUser', 'handlers/admin/getUser.handler');
this.addRoleHandler = createHandler('AddRole', 'handlers/admin/addRole.handler');
this.removeRoleHandler = createHandler('RemoveRole', 'handlers/admin/removeRole.handler');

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
  resources: [userPool.userPoolArn],
});

this.listUsersHandler.addToRolePolicy(cognitoPolicy);
this.getUserHandler.addToRolePolicy(cognitoPolicy);
this.addRoleHandler.addToRolePolicy(cognitoPolicy);
this.removeRoleHandler.addToRolePolicy(cognitoPolicy);
```

### 2. Update LambdaFunctions Interface (`infrastructure/cdk/lib/api-stack.ts`)

Add admin functions to the interface:

```typescript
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
```

### 3. Wire Admin Routes in ApiStack

Update the `addAdminRoutes()` method in `api-stack.ts`:

```typescript
private addAdminRoutes(props: ApiStackProps): void {
  const adminResource = this.api.root.addResource('admin');
  const usersResource = adminResource.addResource('users');
  const userIdResource = usersResource.addResource('{userId}');
  const rolesResource = userIdResource.addResource('roles');
  const roleResource = rolesResource.addResource('{role}');

  // GET /admin/users - List all users
  usersResource.addMethod('GET',
    new apigateway.LambdaIntegration(props.lambdaFunctions.listUsers), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    }
  );

  // GET /admin/users/{userId} - Get user details
  userIdResource.addMethod('GET',
    new apigateway.LambdaIntegration(props.lambdaFunctions.getUser), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    }
  );

  // POST /admin/users/{userId}/roles - Add role
  rolesResource.addMethod('POST',
    new apigateway.LambdaIntegration(props.lambdaFunctions.addRole), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    }
  );

  // DELETE /admin/users/{userId}/roles/{role} - Remove role
  roleResource.addMethod('DELETE',
    new apigateway.LambdaIntegration(props.lambdaFunctions.removeRole), {
      authorizer: this.authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    }
  );

  // Add CORS OPTIONS methods
  this.addCorsOptions(usersResource);
  this.addCorsOptions(userIdResource);
  this.addCorsOptions(rolesResource);
  this.addCorsOptions(roleResource);
}
```

### 4. Update CDK App (`infrastructure/cdk/bin/app.ts`)

Add admin handlers to the lambdaFunctions object passed to ApiStack:

```typescript
const apiStack = new ApiStack(app, stackName('API', config), {
  config,
  env,
  description: 'Event Registration System - API Gateway',
  userPool: authStack.userPool,
  table: databaseStack.table,
  lambdaFunctions: {
    // Event handlers
    listEvents: lambdaStack.listEventsHandler,
    getEvent: lambdaStack.getEventHandler,
    createEvent: lambdaStack.createEventHandler,
    updateEvent: lambdaStack.updateEventHandler,
    deleteEvent: lambdaStack.deleteEventHandler,
    myEvents: lambdaStack.myEventsHandler,
    // Registration handlers
    register: lambdaStack.registerHandler,
    cancelRegistration: lambdaStack.cancelRegistrationHandler,
    listRegistrations: lambdaStack.listRegistrationsHandler,
    eventRegistrations: lambdaStack.eventRegistrationsHandler,
    // Admin handlers
    listUsers: lambdaStack.listUsersHandler,
    getUser: lambdaStack.getUserHandler,
    addRole: lambdaStack.addRoleHandler,
    removeRole: lambdaStack.removeRoleHandler,
  },
});
```

### 5. Remove Mock Integrations

Delete the `createMockIntegration()` method from ApiStack once all routes use Lambda integrations.

## Technical Requirements

### Cognito IAM Permissions for Admin Handlers
Admin handlers need special Cognito permissions:
- `AdminAddUserToGroup` - Add users to roles
- `AdminRemoveUserFromGroup` - Remove users from roles
- `AdminListGroupsForUser` - Get user's current roles
- `ListUsers` - List all users in pool
- `ListUsersInGroup` - Count users per role
- `AdminGetUser` - Get user details

### Environment Variables
All admin handlers need:
```
DYNAMODB_TABLE_NAME: table name
COGNITO_USER_POOL_ID: user pool ID
NODE_OPTIONS: --enable-source-maps
```

## Success Criteria
1. Admin handlers added to LambdaStack
2. Cognito IAM permissions granted to admin handlers
3. All admin routes wired to Lambda functions
4. Mock integrations removed
5. CDK synthesizes successfully
6. TypeScript compiles without errors

## Testing Your Work
```bash
cd infrastructure/cdk
npm run build
npm run synth:dev

# Verify output includes:
# - 4 admin Lambda functions
# - API Gateway routes with Lambda integrations
# - IAM policies for Cognito access
```

## Coordination Note
Developer1 is creating the base LambdaStack. Options:
1. Wait for their PR to merge, then add your changes
2. Work together on the same branch
3. Create your PR with merge dependency

Communicate with the Architect if you need coordination.

## Deliverables
1. Commit your changes with message: `feat: add admin Lambda functions and complete API wiring`
2. Push to `feature/admin-lambda-wiring` branch
3. Create Pull Request to `ai-working` branch

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
