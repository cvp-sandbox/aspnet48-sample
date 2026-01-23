import { ApiError, ApiGatewayEvent, ApiResponse, AuthContext, UserRole } from '../types';
import { forbidden, unauthorized } from '../utils/response';

export function getAuthContext(event: ApiGatewayEvent): AuthContext | null {
  const claims = event.requestContext.authorizer?.claims;

  if (!claims) {
    return null;
  }

  // Parse roles from Cognito groups
  const groupsString = claims['cognito:groups'] || '';
  const roles = groupsString
    .split(',')
    .map((r) => r.trim())
    .filter((r) => ['Admin', 'Organizer', 'User'].includes(r)) as UserRole[];

  return {
    userId: claims.sub,
    email: claims.email,
    username: claims['cognito:username'],
    roles: roles.length > 0 ? roles : ['User'], // Default to User if no groups
  };
}

export function requireAuth(
  event: ApiGatewayEvent
): { success: true; auth: AuthContext } | { success: false; response: ApiResponse<ApiError> } {
  const auth = getAuthContext(event);

  if (!auth) {
    return {
      success: false,
      response: unauthorized('Authentication required'),
    };
  }

  return { success: true, auth };
}

export function requireRoles(
  event: ApiGatewayEvent,
  requiredRoles: UserRole[]
):
  | { success: true; auth: AuthContext }
  | { success: false; response: ApiResponse<ApiError> } {
  const authResult = requireAuth(event);

  if (!authResult.success) {
    return authResult;
  }

  const { auth } = authResult;
  const hasRole = requiredRoles.some((role) => auth.roles.includes(role));

  if (!hasRole) {
    return {
      success: false,
      response: forbidden(`Required role: ${requiredRoles.join(' or ')}`),
    };
  }

  return { success: true, auth };
}

export function isAdmin(auth: AuthContext): boolean {
  return auth.roles.includes('Admin');
}

export function isOrganizer(auth: AuthContext): boolean {
  return auth.roles.includes('Organizer');
}

export function canManageEvent(auth: AuthContext, createdBy: string): boolean {
  return isAdmin(auth) || auth.userId === createdBy;
}
