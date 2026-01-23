import { userService } from '../../services/userService';
import { CognitoPostConfirmationEvent } from '../../types/cognito';

/**
 * Post-Confirmation Trigger
 *
 * Fires after a user confirms their email/account.
 *
 * Responsibilities:
 * 1. Check if this is the first user in the system
 * 2. If first user: Add to Admin and User groups
 * 3. If not first user: Add to User group only
 * 4. Create user profile in DynamoDB
 *
 * The userService.syncUserFromCognito method handles all this logic.
 */
export const handler = async (event: CognitoPostConfirmationEvent): Promise<CognitoPostConfirmationEvent> => {
  console.log('Post-confirmation trigger started', {
    triggerSource: event.triggerSource,
    userName: event.userName,
  });

  // Only process on sign-up confirmation
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') {
    console.log('Skipping: Not a sign-up confirmation', event.triggerSource);
    return event;
  }

  const { sub: userId, email } = event.request.userAttributes;
  const username = event.userName;

  try {
    // Get userPoolId from the event (Cognito provides this in triggers)
    const userPoolId = event.userPoolId;
    console.log('Syncing user from Cognito', { userId, email, username, userPoolId });

    // Use userService.syncUserFromCognito which:
    // - Checks if first user
    // - Assigns appropriate roles (Admin+User for first, User for others)
    // - Creates DynamoDB profile
    await userService.syncUserFromCognito(userId, email, username, userPoolId);

    console.log('User sync completed successfully', { userId, email });
  } catch (error) {
    console.error('Post-confirmation error:', error);
    console.error('Error details:', {
      userId,
      email,
      username,
      errorMessage: (error as Error).message,
      errorStack: (error as Error).stack,
    });

    // Don't throw - allow user to continue even if profile creation fails
    // The user can still authenticate, and we can retry profile creation later
  }

  // Must return the event object for Cognito
  return event;
};
