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
