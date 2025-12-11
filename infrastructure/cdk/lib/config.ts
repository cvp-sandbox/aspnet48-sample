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
