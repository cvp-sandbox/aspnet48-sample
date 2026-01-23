# Developer 1 - Task 1.1: Initialize Project Structure

## Branch Name
`feature/project-setup`

## Context
We are migrating an ASP.NET MVC 5 Event Registration System to a modern AWS serverless architecture using:
- **Backend**: Node.js 20.x Lambda functions
- **Frontend**: Next.js 14 with React 18
- **Database**: DynamoDB
- **Auth**: Amazon Cognito
- **Infrastructure**: AWS CDK (TypeScript)
- **Hosting**: AWS Amplify

See `docs/ARCHITECTURE.md` for the full architecture documentation.

## Your Task
Create the foundational monorepo project structure with npm workspaces, TypeScript configuration, and code quality tooling.

## Instructions

### 1. Create the branch
```bash
git checkout ai-working
git pull origin ai-working
git checkout -b feature/project-setup
```

### 2. Create root package.json with npm workspaces
Create `package.json` at the repository root:
```json
{
  "name": "event-registration-system",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "backend",
    "frontend",
    "infrastructure"
  ],
  "scripts": {
    "build": "npm run build --workspaces",
    "test": "npm run test --workspaces",
    "lint": "eslint . --ext .ts,.tsx",
    "lint:fix": "eslint . --ext .ts,.tsx --fix",
    "format": "prettier --write \"**/*.{ts,tsx,js,jsx,json,md}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx,json,md}\""
  },
  "devDependencies": {
    "@typescript-eslint/eslint-plugin": "^7.0.0",
    "@typescript-eslint/parser": "^7.0.0",
    "eslint": "^8.57.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-import": "^2.29.0",
    "prettier": "^3.2.0",
    "typescript": "^5.4.0"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

### 3. Create backend package
Create `backend/package.json`:
```json
{
  "name": "@event-system/backend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "dependencies": {
    "@aws-sdk/client-dynamodb": "^3.500.0",
    "@aws-sdk/lib-dynamodb": "^3.500.0",
    "@aws-sdk/client-cognito-identity-provider": "^3.500.0",
    "ulid": "^2.3.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.130",
    "@types/jest": "^29.5.0",
    "@types/node": "^20.11.0",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.0",
    "typescript": "^5.4.0"
  }
}
```

Create `backend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

Create placeholder directories:
- `backend/src/handlers/`
- `backend/src/services/`
- `backend/src/repositories/`
- `backend/src/middleware/`
- `backend/src/utils/`
- `backend/src/types/`
- `backend/tests/unit/`
- `backend/tests/integration/`

### 4. Create frontend package
Create `frontend/package.json`:
```json
{
  "name": "@event-system/frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "aws-amplify": "^6.0.0",
    "@aws-amplify/ui-react": "^6.0.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^14.2.0",
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "autoprefixer": "^10.4.0",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.4.0"
  }
}
```

Create `frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create placeholder directories:
- `frontend/app/`
- `frontend/components/`
- `frontend/hooks/`
- `frontend/lib/`
- `frontend/types/`
- `frontend/__tests__/`

### 5. Create infrastructure package
Create `infrastructure/package.json`:
```json
{
  "name": "@event-system/infrastructure",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "cdk": "cdk",
    "synth": "cdk synth",
    "deploy": "cdk deploy --all",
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
    "typescript": "^5.4.0"
  }
}
```

Create `infrastructure/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true
  },
  "include": ["cdk/**/*"],
  "exclude": ["node_modules", "dist", "cdk.out"]
}
```

Create placeholder directories:
- `infrastructure/cdk/bin/`
- `infrastructure/cdk/lib/`

### 6. Create ESLint configuration
Create `.eslintrc.js` at root:
```javascript
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
  },
  plugins: ['@typescript-eslint', 'import'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/recommended',
    'plugin:import/typescript',
    'prettier',
  ],
  settings: {
    'import/resolver': {
      typescript: true,
      node: true,
    },
  },
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
        alphabetize: { order: 'asc' },
      },
    ],
  },
  ignorePatterns: ['node_modules/', 'dist/', '.next/', 'cdk.out/'],
};
```

### 7. Create Prettier configuration
Create `.prettierrc` at root:
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false
}
```

Create `.prettierignore` at root:
```
node_modules/
dist/
.next/
cdk.out/
coverage/
*.min.js
package-lock.json
```

### 8. Update .gitignore
Update the existing `.gitignore` to include Node.js patterns:
```
# Dependencies
node_modules/

# Build outputs
dist/
.next/
out/
cdk.out/

# Environment
.env
.env.local
.env.*.local

# IDE
.idea/
.vscode/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Test coverage
coverage/

# TypeScript
*.tsbuildinfo

# Logs
*.log
npm-debug.log*

# Lock files (keep package-lock.json)
yarn.lock
pnpm-lock.yaml

# Legacy .NET (keep for reference during migration)
# src/EventRegistrationSystem/bin/
# src/EventRegistrationSystem/obj/
```

### 9. Create a placeholder README for the new architecture
Create `README.md` at root (if it doesn't exist) or update it:
```markdown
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
```

## Success Criteria
- [ ] Root `package.json` with npm workspaces configured
- [ ] `backend/` directory with package.json, tsconfig.json, and directory structure
- [ ] `frontend/` directory with package.json, tsconfig.json, and directory structure
- [ ] `infrastructure/` directory with package.json, tsconfig.json, and directory structure
- [ ] `.eslintrc.js` at root with TypeScript configuration
- [ ] `.prettierrc` and `.prettierignore` at root
- [ ] Updated `.gitignore` with Node.js patterns
- [ ] All placeholder directories created
- [ ] `npm install` runs without errors at root level

## When Complete
1. Commit all changes with message: "feat: initialize monorepo structure with npm workspaces"
2. Push to origin: `git push -u origin feature/project-setup`
3. Create a Pull Request to merge into `ai-working` branch
4. Report back: "ARCHITECT TASK COMPLETED: Pull Request #XX"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
