'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useMyEvents } from '@/hooks/useEvents';
import { EventGrid } from '@/components/events/EventGrid';

export default function MyEventsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isOrganizer, isAdmin } = useAuthContext();
  const { events, loading, error } = useMyEvents();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/my-events');
    }
  }, [isAuthenticated, authLoading, router]);

  const canAccess = isOrganizer() || isAdmin();

  useEffect(() => {
    if (!authLoading && isAuthenticated && !canAccess) {
      router.push('/events');
    }
  }, [isAuthenticated, authLoading, canAccess, router]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          You must be an Organizer or Admin to access this page.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Events</h1>
        <Link
          href="/events/create"
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          Create Event
        </Link>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      <EventGrid
        events={events}
        loading={loading}
        emptyMessage="You haven't created any events yet"
      />
    </div>
  );
}
