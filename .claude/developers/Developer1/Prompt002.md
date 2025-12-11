# Developer 1 - Task 1.2: AWS CDK Foundation

## Branch Name
`feature/cdk-foundation`

## Context
You have completed Task 1.1 (Project Setup). The monorepo structure is now in place. This task establishes the AWS CDK foundation that will be used to deploy all infrastructure.

See `docs/ARCHITECTURE.md` for the full architecture documentation.

## Your Task
Set up the AWS CDK application structure with:
- CDK app entry point
- Environment configuration
- Base stack structure
- Deployment documentation

## Instructions

### 1. Create the branch
```bash
git fetch origin
git checkout ai-working
git pull origin ai-working
git checkout -b feature/cdk-foundation
```

### 2. Initialize CDK configuration
Create `infrastructure/cdk.json`:
```json
{
  "app": "npx ts-node --prefer-ts-exts cdk/bin/app.ts",
  "watch": {
    "include": ["**"],
    "exclude": [
      "README.md",
      "cdk*.json",
      "**/*.d.ts",
      "**/*.js",
      "tsconfig.json",
      "package*.json",
      "node_modules",
      "test"
    ]
  },
  "context": {
    "@aws-cdk/aws-lambda:recognizeLayerVersion": true,
    "@aws-cdk/core:checkSecretUsage": true,
    "@aws-cdk/core:target-partitions": ["aws", "aws-cn"],
    "@aws-cdk/aws-apigateway:usagePlanKeyOrderInsensitiveId": true,
    "@aws-cdk/core:stackRelativeExports": true,
    "@aws-cdk/aws-lambda:recognizeVersionProps": true,
    "@aws-cdk/core:enablePartitionLiterals": true,
    "aws-cdk:enableDiffNoFail": "true"
  }
}
```

### 3. Create environment configuration
Create `infrastructure/cdk/lib/config.ts`:
```typescript
export interface EnvironmentConfig {
  envName: string;
  account: string;
  region: string;
  domainName?: string;

  // Feature flags
  enableWaf: boolean;
  enablePointInTimeRecovery: boolean;

  // Capacity settings
  lambdaMemorySize: number;
  lambdaTimeout: number;
}

export const environments: Record<string, EnvironmentConfig> = {
  development: {
    envName: 'dev',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: 'us-east-1',
    enableWaf: false,
    enablePointInTimeRecovery: false,
    lambdaMemorySize: 256,
    lambdaTimeout: 30,
  },
  staging: {
    envName: 'staging',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: 'us-east-1',
    enableWaf: true,
    enablePointInTimeRecovery: true,
    lambdaMemorySize: 512,
    lambdaTimeout: 30,
  },
  production: {
    envName: 'prod',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: 'us-east-1',
    enableWaf: true,
    enablePointInTimeRecovery: true,
    lambdaMemorySize: 1024,
    lambdaTimeout: 30,
  },
};

export function getConfig(environment?: string): EnvironmentConfig {
  const env = environment || process.env.ENVIRONMENT || 'development';
  const config = environments[env];

  if (!config) {
    throw new Error(`Unknown environment: ${env}. Valid environments: ${Object.keys(environments).join(', ')}`);
  }

  return config;
}

// Stack naming convention
export function stackName(baseName: string, config: EnvironmentConfig): string {
  return `EventSystem-${config.envName}-${baseName}`;
}

// Resource naming convention
export function resourceName(baseName: string, config: EnvironmentConfig): string {
  return `event-system-${config.envName}-${baseName}`;
}
```

### 4. Create the CDK app entry point
Create `infrastructure/cdk/bin/app.ts`:
```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';

import { getConfig, stackName } from '../lib/config';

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

// Stacks will be added here as they are created:
// - DatabaseStack (Task 1.3)
// - AuthStack (Task 1.4)
// - ApiStack (Task 2.1)
// - WafStack (Task 2.2)
// - FrontendStack (Task 6.x)

console.log('\n📋 Stack deployment order:');
console.log('1. DatabaseStack - DynamoDB table');
console.log('2. AuthStack - Cognito User Pool');
console.log('3. ApiStack - API Gateway + Lambda');
console.log('4. WafStack - Web Application Firewall (if enabled)');
console.log('5. FrontendStack - Amplify hosting\n');

// Export config for use in stack definitions
export { config, env };
```

### 5. Create a base stack class
Create `infrastructure/cdk/lib/base-stack.ts`:
```typescript
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { EnvironmentConfig, resourceName } from './config';

export interface BaseStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
}

export abstract class BaseStack extends cdk.Stack {
  protected readonly config: EnvironmentConfig;

  constructor(scope: Construct, id: string, props: BaseStackProps) {
    super(scope, id, props);
    this.config = props.config;
  }

  /**
   * Generate a resource name following the naming convention
   */
  protected resourceName(baseName: string): string {
    return resourceName(baseName, this.config);
  }

  /**
   * Add standard outputs for the stack
   */
  protected addOutput(name: string, value: string, description?: string): void {
    new cdk.CfnOutput(this, name, {
      value,
      description,
      exportName: `${this.stackName}-${name}`,
    });
  }
}
```

### 6. Create a placeholder for the database stack
Create `infrastructure/cdk/lib/database-stack.ts`:
```typescript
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
```

### 7. Update the app to include the database stack
Update `infrastructure/cdk/bin/app.ts` to include the database stack:
```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';

import { getConfig, stackName } from '../lib/config';
import { DatabaseStack } from '../lib/database-stack';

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

// Future stacks will be added here:
// - AuthStack (Task 1.4)
// - ApiStack (Task 2.1)
// - WafStack (Task 2.2)
// - FrontendStack (Task 6.x)

console.log('\n📋 Stacks to deploy:');
console.log(`  - ${stackName('Database', config)}`);
console.log('\n');

// Export for reference
export { config, env, databaseStack };
```

### 8. Update infrastructure package.json with ts-node
Update `infrastructure/package.json` to include ts-node:
```json
{
  "name": "@event-system/infrastructure",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "watch": "tsc -w",
    "cdk": "cdk",
    "synth": "cdk synth",
    "synth:dev": "cdk synth -c environment=development",
    "synth:staging": "cdk synth -c environment=staging",
    "synth:prod": "cdk synth -c environment=production",
    "deploy": "cdk deploy --all",
    "deploy:dev": "cdk deploy --all -c environment=development",
    "deploy:staging": "cdk deploy --all -c environment=staging",
    "deploy:prod": "cdk deploy --all -c environment=production",
    "diff": "cdk diff",
    "destroy": "cdk destroy --all"
  },
  "dependencies": {
    "aws-cdk-lib": "^2.130.0",
    "constructs": "^10.3.0",
    "source-map-support": "^0.5.21"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "aws-cdk": "^2.130.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.4.0"
  }
}
```

### 9. Create deployment documentation
Create `infrastructure/README.md`:
```markdown
# Infrastructure - AWS CDK

This package contains the AWS CDK infrastructure code for the Event Registration System.

## Prerequisites

- Node.js 20.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI: `npm install -g aws-cdk`

## Stack Overview

| Stack | Description | Dependencies |
|-------|-------------|--------------|
| DatabaseStack | DynamoDB table with GSIs | None |
| AuthStack | Cognito User Pool | None |
| ApiStack | API Gateway + Lambda functions | DatabaseStack, AuthStack |
| WafStack | Web Application Firewall | ApiStack |
| FrontendStack | Amplify hosting | ApiStack, AuthStack |

## Environment Configuration

Three environments are configured:

- **development** - Local development, minimal features
- **staging** - Pre-production testing, full features
- **production** - Production deployment, full features with retention policies

## Commands

```bash
# Install dependencies
npm install

# Synthesize CloudFormation templates
npm run synth:dev          # Development
npm run synth:staging      # Staging
npm run synth:prod         # Production

# Deploy all stacks
npm run deploy:dev         # Development
npm run deploy:staging     # Staging
npm run deploy:prod        # Production

# View changes before deploying
npm run diff

# Destroy all stacks (use with caution!)
npm run destroy
```

## First-Time Setup

1. Bootstrap CDK in your AWS account (one-time per account/region):
   ```bash
   cdk bootstrap aws://ACCOUNT-ID/us-east-1
   ```

2. Deploy to development:
   ```bash
   npm run deploy:dev
   ```

## Naming Conventions

- Stack names: `EventSystem-{env}-{StackName}`
- Resource names: `event-system-{env}-{resource-name}`

## Environment Variables

Required for deployment:
- `CDK_DEFAULT_ACCOUNT` - AWS account ID (or use `aws configure`)
- `CDK_DEFAULT_REGION` - AWS region (defaults to us-east-1)

Optional:
- `ENVIRONMENT` - Environment name (development/staging/production)
```

### 10. Verify the CDK setup
Run these commands to verify:
```bash
cd infrastructure
npm install
npm run synth:dev
```

This should generate CloudFormation templates in `cdk.out/`.

## Success Criteria
- [ ] `infrastructure/cdk.json` - CDK app configuration
- [ ] `infrastructure/cdk/lib/config.ts` - Environment configuration
- [ ] `infrastructure/cdk/bin/app.ts` - CDK app entry point
- [ ] `infrastructure/cdk/lib/base-stack.ts` - Base stack class
- [ ] `infrastructure/cdk/lib/database-stack.ts` - Placeholder database stack
- [ ] `infrastructure/package.json` - Updated with ts-node
- [ ] `infrastructure/README.md` - Deployment documentation
- [ ] `npm run synth:dev` succeeds and generates CloudFormation
- [ ] No TypeScript compilation errors

## When Complete
1. Commit all changes with message: "feat: add AWS CDK foundation and configuration"
2. Push to origin: `git push -u origin feature/cdk-foundation`
3. Report back: "ARCHITECT TASK COMPLETED: feature/cdk-foundation ready for review"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
