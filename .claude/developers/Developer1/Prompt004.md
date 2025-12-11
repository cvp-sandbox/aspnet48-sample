# Developer 1 - Task 1.4: Cognito Auth Stack

## Branch Name
`feature/cognito-stack`

## Context
You have completed Task 1.3 (DynamoDB Stack). This task implements Amazon Cognito for authentication with:
- User Pool with email-based login
- User groups for roles (Admin, Organizer, User)
- OAuth providers (Google, Facebook) - placeholders
- Optional MFA support
- Lambda triggers for role assignment

## Instructions

### 1. Create the branch
```bash
git fetch origin
git checkout ai-working
git pull origin ai-working
git checkout -b feature/cognito-stack
```

### 2. Create the Cognito Auth Stack
Create `infrastructure/cdk/lib/auth-stack.ts`:
```typescript
import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export interface AuthStackProps extends BaseStackProps {
  // Lambda triggers will be added later
  postConfirmationLambda?: lambda.IFunction;
  preTokenGenerationLambda?: lambda.IFunction;
}

export class AuthStack extends BaseStack {
  public readonly userPool: cognito.UserPool;
  public readonly userPoolClient: cognito.UserPoolClient;
  public readonly userPoolDomain: cognito.UserPoolDomain;

  // User groups
  public readonly adminGroup: cognito.CfnUserPoolGroup;
  public readonly organizerGroup: cognito.CfnUserPoolGroup;
  public readonly userGroup: cognito.CfnUserPoolGroup;

  constructor(scope: Construct, id: string, props: AuthStackProps) {
    super(scope, id, props);

    // Create User Pool
    this.userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: this.resourceName('users'),
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
        username: false,
      },
      autoVerify: {
        email: true,
      },
      standardAttributes: {
        email: {
          required: true,
          mutable: true,
        },
        preferredUsername: {
          required: false,
          mutable: true,
        },
      },
      passwordPolicy: {
        minLength: 6,
        requireLowercase: true,
        requireUppercase: false,
        requireDigits: false,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: this.config.envName === 'prod'
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,

      // MFA Configuration - Optional
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: {
        sms: true,
        otp: true,
      },

      // Email configuration
      email: cognito.UserPoolEmail.withCognito(),

      // Lambda triggers (placeholders - will be connected later)
      lambdaTriggers: {
        postConfirmation: props.postConfirmationLambda,
        preTokenGeneration: props.preTokenGenerationLambda,
      },
    });

    // Create User Pool Domain for hosted UI
    this.userPoolDomain = this.userPool.addDomain('Domain', {
      cognitoDomain: {
        domainPrefix: this.resourceName('auth'),
      },
    });

    // Create User Pool Client
    this.userPoolClient = this.userPool.addClient('WebClient', {
      userPoolClientName: this.resourceName('web-client'),
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      oAuth: {
        flows: {
          authorizationCodeGrant: true,
        },
        scopes: [
          cognito.OAuthScope.EMAIL,
          cognito.OAuthScope.OPENID,
          cognito.OAuthScope.PROFILE,
        ],
        callbackUrls: this.getCallbackUrls(),
        logoutUrls: this.getLogoutUrls(),
      },
      preventUserExistenceErrors: true,
      generateSecret: false,
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
    });

    // Create User Groups for Roles
    this.adminGroup = new cognito.CfnUserPoolGroup(this, 'AdminGroup', {
      userPoolId: this.userPool.userPoolId,
      groupName: 'Admin',
      description: 'Administrators with full system access',
      precedence: 1,
    });

    this.organizerGroup = new cognito.CfnUserPoolGroup(this, 'OrganizerGroup', {
      userPoolId: this.userPool.userPoolId,
      groupName: 'Organizer',
      description: 'Event organizers who can create and manage events',
      precedence: 2,
    });

    this.userGroup = new cognito.CfnUserPoolGroup(this, 'UserGroup', {
      userPoolId: this.userPool.userPoolId,
      groupName: 'User',
      description: 'Regular users who can browse and register for events',
      precedence: 3,
    });

    // Outputs
    this.addOutput('UserPoolId', this.userPool.userPoolId, 'Cognito User Pool ID');
    this.addOutput('UserPoolArn', this.userPool.userPoolArn, 'Cognito User Pool ARN');
    this.addOutput('UserPoolClientId', this.userPoolClient.userPoolClientId, 'Cognito App Client ID');
    this.addOutput('UserPoolDomain', this.userPoolDomain.domainName, 'Cognito Domain');
    this.addOutput('CognitoRegion', cdk.Stack.of(this).region, 'Cognito Region');
  }

  private getCallbackUrls(): string[] {
    const urls = ['http://localhost:3000', 'http://localhost:3000/auth/callback'];

    if (this.config.domainName) {
      urls.push(`https://${this.config.domainName}`);
      urls.push(`https://${this.config.domainName}/auth/callback`);
    }

    return urls;
  }

  private getLogoutUrls(): string[] {
    const urls = ['http://localhost:3000'];

    if (this.config.domainName) {
      urls.push(`https://${this.config.domainName}`);
    }

    return urls;
  }

  /**
   * Add an OAuth identity provider (e.g., Google, Facebook)
   * This is a helper method for future implementation
   */
  public addGoogleProvider(clientId: string, clientSecret: string): cognito.UserPoolIdentityProviderGoogle {
    return new cognito.UserPoolIdentityProviderGoogle(this, 'GoogleProvider', {
      userPool: this.userPool,
      clientId,
      clientSecretValue: cdk.SecretValue.unsafePlainText(clientSecret),
      scopes: ['email', 'profile', 'openid'],
      attributeMapping: {
        email: cognito.ProviderAttribute.GOOGLE_EMAIL,
        preferredUsername: cognito.ProviderAttribute.GOOGLE_NAME,
      },
    });
  }

  public addFacebookProvider(clientId: string, clientSecret: string): cognito.UserPoolIdentityProviderFacebook {
    return new cognito.UserPoolIdentityProviderFacebook(this, 'FacebookProvider', {
      userPool: this.userPool,
      clientId,
      clientSecret,
      scopes: ['email', 'public_profile'],
      attributeMapping: {
        email: cognito.ProviderAttribute.FACEBOOK_EMAIL,
        preferredUsername: cognito.ProviderAttribute.FACEBOOK_NAME,
      },
    });
  }
}
```

### 3. Update the CDK app to include Auth Stack
Update `infrastructure/cdk/bin/app.ts`:
```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';

import { getConfig, stackName } from '../lib/config';
import { DatabaseStack } from '../lib/database-stack';
import { AuthStack } from '../lib/auth-stack';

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

// Future stacks:
// - ApiStack (Task 2.1) - depends on databaseStack and authStack
// - WafStack (Task 2.2) - depends on apiStack
// - FrontendStack - depends on apiStack and authStack

console.log('\n📋 Stacks to deploy:');
console.log(`  - ${stackName('Database', config)}`);
console.log(`  - ${stackName('Auth', config)}`);
console.log('\n');

// Export for reference
export { config, env, databaseStack, authStack };
```

### 4. Verify CDK synth works
```bash
cd infrastructure
npm run synth:dev
```

Check the CloudFormation templates include:
- User Pool with correct configuration
- User Pool Client
- Three user groups (Admin, Organizer, User)
- User Pool Domain

## Success Criteria
- [ ] `infrastructure/cdk/lib/auth-stack.ts` - Complete Cognito stack
- [ ] `infrastructure/cdk/bin/app.ts` - Updated with Auth stack
- [ ] User Pool with email sign-in
- [ ] Three user groups created (Admin, Organizer, User)
- [ ] Optional MFA enabled
- [ ] OAuth helper methods for future provider setup
- [ ] `npm run synth:dev` generates valid CloudFormation
- [ ] No TypeScript compilation errors

## When Complete
1. Commit all changes with message: "feat: implement Cognito User Pool with groups and OAuth support"
2. Push to origin: `git push -u origin feature/cognito-stack`
3. Report back: "ARCHITECT TASK COMPLETED: feature/cognito-stack ready for review"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
