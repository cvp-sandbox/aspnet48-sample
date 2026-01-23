import { CognitoPreTokenGenerationEvent } from '../../types/cognito';

/**
 * Pre-Token-Generation Trigger
 *
 * Fires before tokens are issued to the user.
 *
 * Responsibilities:
 * 1. Add custom claims to the ID token
 * 2. Include user's groups/roles in the token for easier frontend access
 *
 * Groups are already in the token via Cognito groups, but we add a
 * custom claim for easier access by the frontend application.
 */
export const handler = async (
  event: CognitoPreTokenGenerationEvent
): Promise<CognitoPreTokenGenerationEvent> => {
  console.log('Pre-token-generation trigger started', {
    triggerSource: event.triggerSource,
    userName: event.userName,
  });

  // Get user's groups from Cognito
  const groups = event.request.groupConfiguration?.groupsToOverride || [];

  console.log('Adding custom claims', {
    userName: event.userName,
    groups,
  });

  // Add roles as a custom claim for easier frontend access
  // This creates a 'custom:roles' claim with comma-separated role values
  event.response.claimsOverrideDetails = {
    claimsToAddOrOverride: {
      'custom:roles': groups.join(','),
    },
  };

  console.log('Custom claims added successfully', {
    userName: event.userName,
    customRoles: groups.join(','),
  });

  // Return the modified event with custom claims
  return event;
};
