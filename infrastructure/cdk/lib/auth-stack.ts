import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

import { BaseStack, BaseStackProps } from './base-stack';

export interface AuthStackProps extends BaseStackProps {
  table: dynamodb.ITable;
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

    // Create User Pool FIRST (without triggers to avoid circular dependency)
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
      removalPolicy: this.getRemovalPolicy(),
      // Enable deletion protection for production
      deletionProtection: !this.config.enableCleanupOnDestroy,

      // MFA Configuration - Optional
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: {
        sms: true,
        otp: true,
      },

      // Email configuration
      email: cognito.UserPoolEmail.withCognito(),

      // NOTE: Lambda triggers added below after IAM permissions are configured
    });

    // Log retention for trigger functions
    const logRetention = logs.RetentionDays.ONE_WEEK;

    // Create Lambda functions for Cognito triggers
    // NOTE: userPoolId is NOT in environment to avoid circular dependency
    // The Lambda gets userPoolId from the Cognito trigger event at runtime
    const postConfirmationFn = new lambda.Function(this, 'PostConfirmation', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'handlers/triggers/postConfirmation.handler',
      code: lambda.Code.fromAsset('../backend/dist'),
      functionName: this.resourceName('post-confirmation'),
      description: 'Cognito post-confirmation trigger for user setup',
      timeout: cdk.Duration.seconds(30),
      environment: {
        DYNAMODB_TABLE_NAME: props.table.tableName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      logGroup: new logs.LogGroup(this, 'PostConfirmationLogs', {
        logGroupName: `/aws/lambda/${this.resourceName('post-confirmation')}`,
        retention: logRetention,
        removalPolicy: this.getRemovalPolicy(),
      }),
    });

    const preTokenGenerationFn = new lambda.Function(this, 'PreTokenGeneration', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'handlers/triggers/preTokenGeneration.handler',
      code: lambda.Code.fromAsset('../backend/dist'),
      functionName: this.resourceName('pre-token-generation'),
      description: 'Cognito pre-token-generation trigger for custom claims',
      timeout: cdk.Duration.seconds(10),
      environment: {
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      logGroup: new logs.LogGroup(this, 'PreTokenGenerationLogs', {
        logGroupName: `/aws/lambda/${this.resourceName('pre-token-generation')}`,
        retention: logRetention,
        removalPolicy: this.getRemovalPolicy(),
      }),
    });

    // Grant permissions to Lambda functions
    // Post-confirmation needs to:
    // 1. Read/write to DynamoDB (create user profile)
    // 2. Add users to Cognito groups
    // 3. List users (to check if first user)
    props.table.grantReadWriteData(postConfirmationFn);

    // Use a constructed ARN pattern to avoid circular dependency
    // The actual userPoolId will be resolved at deploy time
    const cognitoArnPattern = cdk.Stack.of(this).formatArn({
      service: 'cognito-idp',
      resource: 'userpool',
      resourceName: '*',
    });

    postConfirmationFn.addToRolePolicy(new cdk.aws_iam.PolicyStatement({
      effect: cdk.aws_iam.Effect.ALLOW,
      actions: [
        'cognito-idp:AdminAddUserToGroup',
        'cognito-idp:ListUsers',
        'cognito-idp:AdminListGroupsForUser',
        'cognito-idp:ListUsersInGroup',
      ],
      resources: [cognitoArnPattern],
    }));

    // Add Lambda triggers to UserPool
    this.userPool.addTrigger(cognito.UserPoolOperation.POST_CONFIRMATION, postConfirmationFn);
    this.userPool.addTrigger(cognito.UserPoolOperation.PRE_TOKEN_GENERATION, preTokenGenerationFn);
    // NOTE: COGNITO_USER_POOL_ID is passed from the trigger event, not environment
    // This avoids circular dependency between UserPool and Lambda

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

    // Hosted UI URL for OAuth flows
    const hostedUiUrl = `https://${this.userPoolDomain.domainName}.auth.${cdk.Stack.of(this).region}.amazoncognito.com`;
    this.addOutput('HostedUiUrl', hostedUiUrl, 'Cognito Hosted UI URL');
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
