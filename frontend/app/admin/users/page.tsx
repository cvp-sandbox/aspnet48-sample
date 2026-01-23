'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useUsers } from '@/hooks/useAdmin';
import { UserTable } from '@/components/admin/UserTable';

export default function AdminUsersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isAdmin } = useAuthContext();
  const { users, loading, error, hasMore, loadMore } = useUsers();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/admin/users');
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && !isAdmin()) {
      router.push('/events');
    }
  }, [isAuthenticated, authLoading, isAdmin, router]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin()) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          Access Denied: You must be an administrator to access this page.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link href="/admin" className="inline-block mb-6 text-primary hover:underline">
        ← Back to Dashboard
      </Link>

      <h1 className="text-3xl font-bold mb-8">Users</h1>

      {error && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      <UserTable users={users} loading={loading} />

      {hasMore && !loading && (
        <div className="mt-6 text-center">
          <button
            onClick={loadMore}
            className="px-6 py-2 border rounded-md hover:bg-accent"
          >
            Load More Users
          </button>
        </div>
      )}
    </div>
  );
}
