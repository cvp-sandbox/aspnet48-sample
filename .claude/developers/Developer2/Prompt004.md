# Task: Cognito Lambda Triggers Implementation

## Context
You are Developer2 working on the Event Registration System migration. The registration handlers have been merged (PR #10). Now we need to implement Cognito Lambda triggers for automatic user setup after registration.

## Prerequisites
- Cognito User Pool is configured with groups (Admin, Organizer, User)
- User repository and service are in place
- DynamoDB table exists with user profile support

## Your Task
Implement Cognito Lambda triggers for post-confirmation and pre-token-generation.

## Branch
Create and work on branch: `feature/cognito-triggers`

## Files to Create

### 1. Post-Confirmation Trigger (`backend/src/handlers/triggers/postConfirmation.ts`)

This trigger fires after a user confirms their email/account.

```typescript
// Purpose:
// 1. Check if this is the first user in the system
// 2. If first user: Add to Admin and User groups
// 3. If not first user: Add to User group only
// 4. Create user profile in DynamoDB
//
// Event structure (Cognito Post Confirmation):
// {
//   triggerSource: 'PostConfirmation_ConfirmSignUp',
//   userName: string,
//   request: {
//     userAttributes: {
//       sub: string,
//       email: string,
//       email_verified: string,
//       'cognito:user_status': string
//     }
//   }
// }
```

### 2. Pre-Token-Generation Trigger (`backend/src/handlers/triggers/preTokenGeneration.ts`)

This trigger fires before tokens are issued.

```typescript
// Purpose:
// 1. Add custom claims to the ID token
// 2. Include user's groups/roles in the token
//
// Event structure (Cognito Pre Token Generation):
// {
//   triggerSource: 'TokenGeneration_*',
//   userName: string,
//   request: {
//     userAttributes: { ... },
//     groupConfiguration: {
//       groupsToOverride: string[],
//       iamRolesToOverride: string[],
//       preferredRole: string
//     }
//   },
//   response: {
//     claimsOverrideDetails: {
//       claimsToAddOrOverride: { ... },
//       claimsToSuppress: string[],
//       groupOverrideDetails: { ... }
//     }
//   }
// }
```

### 3. Update CDK Auth Stack (`infrastructure/cdk/lib/auth-stack.ts`)

Add Lambda trigger configuration to the Cognito User Pool:
- Connect postConfirmation trigger
- Connect preTokenGeneration trigger
- Grant necessary IAM permissions

### 4. Trigger Types (`backend/src/types/cognito.ts`)

```typescript
export interface CognitoPostConfirmationEvent {
  version: string;
  triggerSource: 'PostConfirmation_ConfirmSignUp' | 'PostConfirmation_ConfirmForgotPassword';
  region: string;
  userPoolId: string;
  userName: string;
  callerContext: {
    awsSdkVersion: string;
    clientId: string;
  };
  request: {
    userAttributes: {
      sub: string;
      email: string;
      email_verified: string;
      'cognito:user_status': string;
      [key: string]: string;
    };
  };
  response: Record<string, never>;
}

export interface CognitoPreTokenGenerationEvent {
  version: string;
  triggerSource: string;
  region: string;
  userPoolId: string;
  userName: string;
  callerContext: {
    awsSdkVersion: string;
    clientId: string;
  };
  request: {
    userAttributes: {
      sub: string;
      email: string;
      [key: string]: string;
    };
    groupConfiguration: {
      groupsToOverride?: string[];
      iamRolesToOverride?: string[];
      preferredRole?: string;
    };
  };
  response: {
    claimsOverrideDetails?: {
      claimsToAddOrOverride?: Record<string, string>;
      claimsToSuppress?: string[];
      groupOverrideDetails?: {
        groupsToOverride?: string[];
        iamRolesToOverride?: string[];
        preferredRole?: string;
      };
    };
  };
}
```

## Technical Requirements

### Post-Confirmation Logic
```typescript
export const handler = async (event: CognitoPostConfirmationEvent) => {
  // Only process on sign-up confirmation
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') {
    return event;
  }

  const { sub: userId, email } = event.request.userAttributes;
  const username = event.userName;

  try {
    // Use userService.syncUserFromCognito which:
    // - Checks if first user
    // - Assigns appropriate roles
    // - Creates DynamoDB profile
    await userService.syncUserFromCognito(userId, email, username);
  } catch (error) {
    console.error('Post-confirmation error:', error);
    // Don't throw - allow user to continue even if profile creation fails
  }

  // Must return the event object
  return event;
};
```

### Pre-Token-Generation Logic
```typescript
export const handler = async (event: CognitoPreTokenGenerationEvent) => {
  // Groups are already in the token via Cognito groups
  // We can add additional claims if needed

  const groups = event.request.groupConfiguration?.groupsToOverride || [];

  // Add roles as a custom claim for easier frontend access
  event.response.claimsOverrideDetails = {
    claimsToAddOrOverride: {
      'custom:roles': groups.join(','),
    },
  };

  return event;
};
```

### CDK Lambda Configuration
```typescript
// In auth-stack.ts, create Lambda functions for triggers
const postConfirmationFn = new lambda.Function(this, 'PostConfirmation', {
  runtime: lambda.Runtime.NODEJS_20_X,
  handler: 'handlers/triggers/postConfirmation.handler',
  code: lambda.Code.fromAsset('../backend/dist'),
  environment: {
    DYNAMODB_TABLE_NAME: props.tableName,
    COGNITO_USER_POOL_ID: userPool.userPoolId,
  },
});

// Grant permissions
table.grantReadWriteData(postConfirmationFn);
userPool.grant(postConfirmationFn, 'cognito-idp:AdminAddUserToGroup');
userPool.grant(postConfirmationFn, 'cognito-idp:ListUsers');

// Add trigger to user pool
userPool.addTrigger(cognito.UserPoolOperation.POST_CONFIRMATION, postConfirmationFn);
```

## Success Criteria
1. Post-confirmation trigger implements first-user-is-admin logic
2. Pre-token-generation trigger adds custom roles claim
3. CDK stack updated with trigger Lambda functions
4. Proper IAM permissions granted
5. TypeScript compiles without errors
6. Trigger types properly defined
7. Error handling doesn't break user registration flow

## Testing Your Work
```bash
cd backend
npm run build

cd ../infrastructure
npm run synth:dev
```

## Deliverables
1. Commit your changes with message: `feat: implement Cognito Lambda triggers`
2. Push to `feature/cognito-triggers` branch
3. Create Pull Request to `ai-working` branch with:
   - Explanation of trigger flow
   - IAM permissions required
   - First-user logic explanation

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
