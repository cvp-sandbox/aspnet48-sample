'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  signIn,
  signUp,
  signOut,
  confirmSignUp,
  resetPassword,
  confirmResetPassword,
  getCurrentUser,
  fetchAuthSession,
  type SignInInput,
  type SignUpInput,
} from 'aws-amplify/auth';

import { User, UserRole, AuthState } from '@/types';

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  const checkAuth = useCallback(async () => {
    try {
      const cognitoUser = await getCurrentUser();
      const session = await fetchAuthSession();

      // Extract user info from tokens
      const idToken = session.tokens?.idToken;
      const payload = idToken?.payload;

      // Debug: log the token payload to see what groups are present
      console.log('[Auth] Token payload:', payload);
      console.log('[Auth] cognito:groups:', payload?.['cognito:groups']);

      const user: User = {
        userId: cognitoUser.userId,
        email: (payload?.email as string) || '',
        username: cognitoUser.username,
        roles: parseRoles(payload?.['cognito:groups'] as string[] | undefined),
      };

      console.log('[Auth] Parsed roles:', user.roles);

      setAuthState({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email: string, password: string) => {
    const input: SignInInput = {
      username: email,
      password,
    };

    const result = await signIn(input);

    if (result.isSignedIn) {
      await checkAuth();
    }

    return result;
  };

  const register = async (email: string, password: string) => {
    const input: SignUpInput = {
      username: email,
      password,
      options: {
        userAttributes: {
          email,
        },
      },
    };

    return signUp(input);
  };

  const confirmRegistration = async (email: string, code: string) => {
    return confirmSignUp({
      username: email,
      confirmationCode: code,
    });
  };

  const logout = async () => {
    await signOut();
    setAuthState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  };

  const forgotPassword = async (email: string) => {
    return resetPassword({ username: email });
  };

  const confirmForgotPassword = async (
    email: string,
    code: string,
    newPassword: string
  ) => {
    return confirmResetPassword({
      username: email,
      confirmationCode: code,
      newPassword,
    });
  };

  const hasRole = (role: UserRole): boolean => {
    return authState.user?.roles.includes(role) ?? false;
  };

  const isAdmin = (): boolean => hasRole('Admin');
  const isOrganizer = (): boolean => hasRole('Organizer');

  return {
    ...authState,
    login,
    register,
    confirmRegistration,
    logout,
    forgotPassword,
    confirmForgotPassword,
    hasRole,
    isAdmin,
    isOrganizer,
    refreshAuth: checkAuth,
  };
}

function parseRoles(groups: string[] | undefined): UserRole[] {
  if (!groups || !Array.isArray(groups)) {
    return ['User'];
  }

  const validRoles: UserRole[] = [];
  for (const group of groups) {
    if (group === 'Admin' || group === 'Organizer' || group === 'User') {
      validRoles.push(group);
    }
  }

  return validRoles.length > 0 ? validRoles : ['User'];
}
