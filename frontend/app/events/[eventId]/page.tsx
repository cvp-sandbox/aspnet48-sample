'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useEvent } from '@/hooks/useEvents';
import { RegistrationButton } from '@/components/events/RegistrationButton';
import { formatDate } from '@/lib/utils';
import { eventsApi } from '@/lib/api';

export default function EventDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.eventId as string;

  const { isAuthenticated, isLoading: authLoading, user, isAdmin } = useAuthContext();
  const { event, loading, error, refresh } = useEvent(eventId);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/events/' + eventId);
    }
  }, [isAuthenticated, authLoading, router, eventId]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-12 bg-muted rounded w-3/4"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          {error || 'Event not found'}
        </div>
        <Link href="/events" className="inline-block mt-4 text-primary hover:underline">
          ← Back to Events
        </Link>
      </div>
    );
  }

  const isCreator = user?.userId === event.createdBy;
  const canEdit = isCreator || isAdmin();

  // Debug: log the values to understand the canEdit logic
  console.log('[EventDetails] canEdit debug:', {
    userId: user?.userId,
    eventCreatedBy: event.createdBy,
    isCreator,
    isAdmin: isAdmin(),
    userRoles: user?.roles,
    canEdit,
  });

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this event? This cannot be undone.')) {
      return;
    }

    try {
      await eventsApi.delete(eventId);
      router.push('/events');
    } catch (err) {
      alert('Failed to delete event: ' + (err as Error).message);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Link href="/events" className="inline-block mb-6 text-primary hover:underline">
        ← Back to Events
      </Link>

      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-4">{event.name}</h1>

          <div className="space-y-3 text-lg">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📅</span>
              <span>{formatDate(event.eventDate)}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-2xl">📍</span>
              <span>{event.location}</span>
            </div>
          </div>
        </div>

        {event.description && (
          <div className="prose max-w-none">
            <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
          </div>
        )}

        <div className="border-t pt-6">
          <div className="flex items-center gap-2 text-lg mb-6">
            <span className="text-2xl">👥</span>
            <span>
              Registrations:{' '}
              {event.maxAttendees === 0
                ? `${event.registrationCount} (Unlimited)`
                : `${event.registrationCount}/${event.maxAttendees}`}
            </span>
          </div>

          <RegistrationButton event={event} onSuccess={refresh} />
        </div>

        {canEdit && (
          <div className="border-t pt-6 flex gap-4">
            <Link
              href={`/events/${eventId}/edit`}
              className="px-4 py-2 border rounded-md hover:bg-accent"
            >
              Edit Event
            </Link>
            <button
              onClick={handleDelete}
              className="px-4 py-2 border border-destructive text-destructive rounded-md hover:bg-destructive/10"
            >
              Delete Event
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
