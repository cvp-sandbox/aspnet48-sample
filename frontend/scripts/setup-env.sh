#!/bin/bash
# Setup frontend environment from CDK outputs

set -e

ENVIRONMENT=${1:-development}
STACK_PREFIX="EventSystem-${ENVIRONMENT}"

echo "Fetching CDK stack outputs for ${ENVIRONMENT}..."

# Get API endpoint (remove trailing slash)
API_URL=$(aws cloudformation describe-stacks \
  --stack-name "${STACK_PREFIX}-API" \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text | sed 's:/*$::')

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
