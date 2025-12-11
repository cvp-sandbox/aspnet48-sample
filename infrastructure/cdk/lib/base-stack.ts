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
