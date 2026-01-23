'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useUser } from '@/hooks/useAdmin';
import { UserCard } from '@/components/admin/UserCard';

export default function AdminUserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;

  const { isAuthenticated, isLoading: authLoading, isAdmin } = useAuthContext();
  const { user, loading, error, refresh } = useUser(userId);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/admin/users/' + userId);
    }
  }, [isAuthenticated, authLoading, router, userId]);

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

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          {error || 'User not found'}
        </div>
        <Link href="/admin/users" className="inline-block mt-4 text-primary hover:underline">
          ← Back to Users
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Link href="/admin/users" className="inline-block mb-6 text-primary hover:underline">
        ← Back to Users
      </Link>

      <UserCard user={user} onRoleChange={refresh} />
    </div>
  );
}
