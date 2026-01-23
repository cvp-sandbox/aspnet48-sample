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

  // Cleanup behavior - when true, all resources are deleted on stack destroy
  // when false (production), critical resources are retained
  enableCleanupOnDestroy: boolean;
}

// Default region can be overridden via CDK_DEFAULT_REGION environment variable
const defaultRegion = process.env.CDK_DEFAULT_REGION || 'us-east-1';

export const environments: Record<string, EnvironmentConfig> = {
  development: {
    envName: 'dev',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: defaultRegion,
    enableWaf: false,
    enablePointInTimeRecovery: false,
    lambdaMemorySize: 256,
    lambdaTimeout: 30,
    enableCleanupOnDestroy: true,
  },
  staging: {
    envName: 'staging',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: defaultRegion,
    enableWaf: true,
    enablePointInTimeRecovery: true,
    lambdaMemorySize: 512,
    lambdaTimeout: 30,
    enableCleanupOnDestroy: true,
  },
  production: {
    envName: 'prod',
    account: process.env.CDK_DEFAULT_ACCOUNT || '',
    region: defaultRegion,
    enableWaf: true,
    enablePointInTimeRecovery: true,
    lambdaMemorySize: 1024,
    lambdaTimeout: 30,
    enableCleanupOnDestroy: false, // Production retains data on destroy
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

// Helper to validate environment configuration
export function validateConfig(config: EnvironmentConfig): void {
  if (!config.account) {
    console.warn('Warning: CDK_DEFAULT_ACCOUNT not set. Run: eval "$(aws configure export-credentials --format env)"');
  }
  if (!config.region) {
    throw new Error('Region must be specified. Set CDK_DEFAULT_REGION environment variable.');
  }
}
