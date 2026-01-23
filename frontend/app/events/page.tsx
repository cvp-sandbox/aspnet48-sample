'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useEvents } from '@/hooks/useEvents';
import { EventGrid } from '@/components/events/EventGrid';

export default function EventsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isOrganizer, isAdmin } = useAuthContext();
  const { events, loading, error, hasMore, loadMore } = useEvents();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/events');
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const canCreateEvents = isOrganizer() || isAdmin();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Events</h1>
        {canCreateEvents && (
          <Link
            href="/events/create"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Create Event
          </Link>
        )}
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      <EventGrid events={events} loading={loading} emptyMessage="No events available" />

      {hasMore && !loading && (
        <div className="mt-8 text-center">
          <button
            onClick={loadMore}
            className="px-6 py-2 border rounded-md hover:bg-accent"
          >
            Load More Events
          </button>
        </div>
      )}
    </div>
  );
}
