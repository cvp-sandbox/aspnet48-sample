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
   * Get the appropriate removal policy based on environment configuration.
   * - Production: RETAIN (preserves resources on stack deletion)
   * - Dev/Staging: DESTROY (cleans up resources on stack deletion)
   */
  protected getRemovalPolicy(): cdk.RemovalPolicy {
    return this.config.enableCleanupOnDestroy
      ? cdk.RemovalPolicy.DESTROY
      : cdk.RemovalPolicy.RETAIN;
  }

  /**
   * Check if this environment should auto-delete resources on stack destroy
   */
  protected shouldAutoDelete(): boolean {
    return this.config.enableCleanupOnDestroy;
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
