# Event Registration System

A serverless event registration application built with AWS services.

## Architecture

- **Frontend**: Next.js 14 (React 18) hosted on AWS Amplify
- **Backend**: Node.js Lambda functions
- **Database**: Amazon DynamoDB
- **Authentication**: Amazon Cognito
- **Infrastructure**: AWS CDK

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

## Project Structure

```
.
├── backend/          # Lambda functions and API logic
├── frontend/         # Next.js React application
├── infrastructure/   # AWS CDK stacks
├── docs/            # Architecture and documentation
└── src/             # Legacy ASP.NET application (reference only)
```

## Getting Started

### Prerequisites

- Node.js 20.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI (`npm install -g aws-cdk`)

### Installation

```bash
npm install
```

### Development

```bash
# Frontend development server
cd frontend && npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

### Deployment

```bash
# Deploy to staging
cd infrastructure && npm run deploy:staging

# Deploy to production
cd infrastructure && npm run deploy:prod
```

## License

Private - All rights reserved
