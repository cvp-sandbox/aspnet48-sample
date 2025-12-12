# Task: Frontend Deployment Configuration

## Context
You are Developer3 working on the Event Registration System deployment. The CDK stacks will output values needed by the frontend (API endpoint, Cognito config). You need to configure the frontend for deployment.

## Prerequisites
- Frontend Next.js app exists with Amplify integration
- Auth and event pages are implemented
- CDK stacks will provide configuration values

## Your Task
Configure the frontend for deployment with proper environment handling and Amplify configuration.

## Branch
Create and work on branch: `feature/frontend-deployment`

## Files to Create/Modify

### 1. Environment Configuration (`.env.example`)

Create `frontend/.env.example`:
```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod

# Cognito Configuration
NEXT_PUBLIC_AWS_REGION=us-east-1
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
NEXT_PUBLIC_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxx

# Optional: Cognito Domain for hosted UI
NEXT_PUBLIC_COGNITO_DOMAIN=your-app-dev.auth.us-east-1.amazoncognito.com
```

### 2. Update Amplify Configuration (`frontend/lib/amplify.ts`)

Create or update the Amplify configuration file:

```typescript
import { Amplify } from 'aws-amplify';

export function configureAmplify() {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!,
        userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID!,
        signUpVerificationMethod: 'code',
        loginWith: {
          email: true,
        },
      },
    },
  });
}

// Validate required environment variables
export function validateConfig(): void {
  const required = [
    'NEXT_PUBLIC_API_URL',
    'NEXT_PUBLIC_COGNITO_USER_POOL_ID',
    'NEXT_PUBLIC_COGNITO_CLIENT_ID',
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.warn(`Missing environment variables: ${missing.join(', ')}`);
  }
}
```

### 3. Update API Client (`frontend/lib/api.ts`)

Ensure the API client uses the environment variable:

```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Add error handling for missing config
if (!process.env.NEXT_PUBLIC_API_URL && typeof window !== 'undefined') {
  console.warn('NEXT_PUBLIC_API_URL not set, using localhost');
}
```

### 4. Update Root Layout (`frontend/app/layout.tsx`)

Ensure Amplify is configured on app load:

```typescript
import { configureAmplify, validateConfig } from '@/lib/amplify';

// Configure Amplify on app initialization
configureAmplify();
validateConfig();
```

### 5. Create Deployment Script (`frontend/scripts/setup-env.sh`)

```bash
#!/bin/bash
# Setup frontend environment from CDK outputs

set -e

ENVIRONMENT=${1:-development}
STACK_PREFIX="EventSystem-${ENVIRONMENT}"

echo "Fetching CDK stack outputs for ${ENVIRONMENT}..."

# Get API endpoint
API_URL=$(aws cloudformation describe-stacks \
  --stack-name "${STACK_PREFIX}-API" \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text)

# Get Cognito User Pool ID
USER_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name "${STACK_PREFIX}-Auth" \
  --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
  --output text)

# Get Cognito Client ID
CLIENT_ID=$(aws cloudformation describe-stacks \
  --stack-name "${STACK_PREFIX}-Auth" \
  --query 'Stacks[0].Outputs[?OutputKey==`UserPoolClientId`].OutputValue' \
  --output text)

# Get Region
REGION=$(aws cloudformation describe-stacks \
  --stack-name "${STACK_PREFIX}-Auth" \
  --query 'Stacks[0].StackId' \
  --output text | cut -d: -f4)

# Create .env.local file
cat > .env.local << EOF
# Generated from CDK stack outputs
# Environment: ${ENVIRONMENT}
# Generated at: $(date)

NEXT_PUBLIC_API_URL=${API_URL}
NEXT_PUBLIC_AWS_REGION=${REGION}
NEXT_PUBLIC_COGNITO_USER_POOL_ID=${USER_POOL_ID}
NEXT_PUBLIC_COGNITO_CLIENT_ID=${CLIENT_ID}
EOF

echo "Created .env.local with:"
echo "  API_URL: ${API_URL}"
echo "  REGION: ${REGION}"
echo "  USER_POOL_ID: ${USER_POOL_ID}"
echo "  CLIENT_ID: ${CLIENT_ID}"
```

Make it executable: `chmod +x scripts/setup-env.sh`

### 6. Add CDK Stack Outputs

Update `infrastructure/cdk/lib/api-stack.ts` to export the API endpoint:

```typescript
// At the end of the constructor
new cdk.CfnOutput(this, 'ApiEndpoint', {
  value: this.api.url,
  description: 'API Gateway endpoint URL',
  exportName: this.resourceName('ApiEndpoint'),
});
```

Update `infrastructure/cdk/lib/auth-stack.ts` to export Cognito values:

```typescript
// At the end of the constructor
new cdk.CfnOutput(this, 'UserPoolId', {
  value: this.userPool.userPoolId,
  description: 'Cognito User Pool ID',
  exportName: this.resourceName('UserPoolId'),
});

new cdk.CfnOutput(this, 'UserPoolClientId', {
  value: this.userPoolClient.userPoolClientId,
  description: 'Cognito User Pool Client ID',
  exportName: this.resourceName('UserPoolClientId'),
});

new cdk.CfnOutput(this, 'UserPoolDomain', {
  value: this.userPoolDomain.domainName,
  description: 'Cognito User Pool Domain',
  exportName: this.resourceName('UserPoolDomain'),
});
```

### 7. Update .gitignore

Add to `frontend/.gitignore`:
```
# Environment files
.env.local
.env.development.local
.env.production.local

# Keep example
!.env.example
```

### 8. Add npm Scripts

Update `frontend/package.json`:
```json
{
  "scripts": {
    "setup:dev": "bash scripts/setup-env.sh development",
    "setup:staging": "bash scripts/setup-env.sh staging",
    "setup:prod": "bash scripts/setup-env.sh production"
  }
}
```

## Testing Locally Before Deployment

1. Create a local `.env.local` for testing:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_AWS_REGION=us-east-1
NEXT_PUBLIC_COGNITO_USER_POOL_ID=local-testing
NEXT_PUBLIC_COGNITO_CLIENT_ID=local-testing
```

2. Run the development server:
```bash
npm run dev
```

3. Verify no environment warnings in console

## Success Criteria
1. `.env.example` documents all required variables
2. Amplify configuration uses environment variables
3. API client uses configurable base URL
4. Setup script can fetch CDK outputs
5. CDK stacks export required values
6. Build succeeds with example env: `npm run build`
7. Lint passes: `npm run lint`

## Testing Your Work
```bash
cd frontend

# Copy example env for testing
cp .env.example .env.local

# Build to verify no hardcoded values cause issues
npm run build

# Lint
npm run lint
```

## Deliverables
1. Commit your changes with message: `feat: configure frontend for deployment`
2. Push to `feature/frontend-deployment` branch
3. Create Pull Request to `ai-working` branch

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
