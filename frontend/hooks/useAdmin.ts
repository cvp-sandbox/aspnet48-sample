'use client';

import { useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '@/types';
import { adminApi } from '@/lib/api';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextToken, setNextToken] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(true);

  const loadUsers = useCallback(async (token?: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminApi.listUsers({ limit: 20, nextToken: token });

      if (token) {
        setUsers((prev) => [...prev, ...response.items]);
      } else {
        setUsers(response.items);
      }

      setNextToken(response.nextToken);
      setHasMore(!!response.nextToken);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const loadMore = useCallback(() => {
    if (nextToken && !loading) {
      loadUsers(nextToken);
    }
  }, [nextToken, loading, loadUsers]);

  const refresh = useCallback(() => {
    loadUsers();
  }, [loadUsers]);

  return { users, loading, error, hasMore, loadMore, refresh };
}

export function useUser(userId: string) {
  const [user, setUser] = useState<(User & { roles: string[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUser = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await adminApi.getUser(userId);
      setUser(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const refresh = useCallback(() => {
    loadUser();
  }, [loadUser]);

  return { user, loading, error, refresh };
}

export function useRoleManagement(userId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addRole = useCallback(
    async (role: UserRole) => {
      try {
        setLoading(true);
        setError(null);
        await adminApi.addRole(userId, role);
        return true;
      } catch (err) {
        setError((err as Error).message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  const removeRole = useCallback(
    async (role: UserRole) => {
      try {
        setLoading(true);
        setError(null);
        await adminApi.removeRole(userId, role);
        return true;
      } catch (err) {
        setError((err as Error).message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  return { addRole, removeRole, loading, error };
}
