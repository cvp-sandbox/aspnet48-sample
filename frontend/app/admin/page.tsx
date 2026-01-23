'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useUsers } from '@/hooks/useAdmin';

export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isAdmin } = useAuthContext();
  const { users, loading } = useUsers();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/admin');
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

  const totalUsers = users?.length || 0;
  const adminCount = users?.filter((u) => u.roles?.includes('Admin')).length || 0;
  const organizerCount = users?.filter((u) => u.roles?.includes('Organizer')).length || 0;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">📊 Overview</h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="border rounded-lg p-6 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-muted rounded w-1/3"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border rounded-lg p-6 bg-card">
              <div className="text-sm text-muted-foreground mb-2">Total Users</div>
              <div className="text-3xl font-bold">{totalUsers}</div>
            </div>

            <div className="border rounded-lg p-6 bg-card">
              <div className="text-sm text-muted-foreground mb-2">Admins</div>
              <div className="text-3xl font-bold text-red-600 dark:text-red-400">{adminCount}</div>
            </div>

            <div className="border rounded-lg p-6 bg-card">
              <div className="text-sm text-muted-foreground mb-2">Organizers</div>
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {organizerCount}
              </div>
            </div>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <Link
          href="/admin/users"
          className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          Manage Users →
        </Link>
      </div>
    </div>
  );
}
