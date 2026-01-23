#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';

import { getConfig, stackName, validateConfig } from '../lib/config';
import { DatabaseStack } from '../lib/database-stack';
import { AuthStack } from '../lib/auth-stack';
import { LambdaStack } from '../lib/lambda-stack';
import { ApiStack } from '../lib/api-stack';

const app = new cdk.App();

// Get environment from context or environment variable
const environment = app.node.tryGetContext('environment') || process.env.ENVIRONMENT || 'development';
const config = getConfig(environment);

// Validate configuration
validateConfig(config);

console.log(`\n======================================`);
console.log(`Deploying to environment: ${config.envName}`);
console.log(`Region: ${config.region}`);
console.log(`Account: ${config.account || 'Not set (will use default)'}`);
console.log(`Cleanup on destroy: ${config.enableCleanupOnDestroy ? 'ENABLED (resources will be deleted)' : 'DISABLED (resources retained)'}`);
console.log(`======================================\n`);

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

// Auth Stack (depends on Database for Lambda triggers)
const authStack = new AuthStack(app, stackName('Auth', config), {
  config,
  env,
  description: 'Event Registration System - Cognito Authentication',
  table: databaseStack.table,
});
authStack.addDependency(databaseStack);

// Lambda Stack (depends on Database and Auth)
const lambdaStack = new LambdaStack(app, stackName('Lambda', config), {
  config,
  env,
  description: 'Event Registration System - Lambda Functions',
  table: databaseStack.table,
  userPool: authStack.userPool,
});
lambdaStack.addDependency(databaseStack);
lambdaStack.addDependency(authStack);

// API Stack (depends on Lambda for integrations)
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

// Ensure proper deployment order
apiStack.addDependency(lambdaStack);

// Future stacks:
// - WafStack (Task 2.2) - depends on apiStack
// - FrontendStack - depends on apiStack and authStack

console.log('\n📋 Stacks to deploy:');
console.log(`  - ${stackName('Database', config)}`);
console.log(`  - ${stackName('Auth', config)}`);
console.log(`  - ${stackName('Lambda', config)}`);
console.log(`  - ${stackName('API', config)}`);

console.log('\n📝 Deployment commands:');
console.log(`  Deploy:   npm run deploy:${environment === 'development' ? 'dev' : environment}`);
console.log(`  Preview:  npm run diff`);
console.log(`  Destroy:  npm run destroy`);

if (config.enableCleanupOnDestroy) {
  console.log('\n⚠️  Warning: This environment will DELETE all resources on stack destroy.');
  console.log('   For production, use enableCleanupOnDestroy: false to retain data.');
} else {
  console.log('\n✅ Production mode: Resources will be RETAINED on stack destroy.');
  console.log('   DynamoDB table and Cognito user pool have deletion protection enabled.');
}

console.log('\n');

// Export for reference
export { config, env, databaseStack, authStack, lambdaStack, apiStack };
