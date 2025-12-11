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
