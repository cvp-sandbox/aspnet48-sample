'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useMyRegistrations } from '@/hooks/useRegistrations';
import { formatShortDate } from '@/lib/utils';
import { registrationsApi } from '@/lib/api';

export default function MyRegistrationsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthContext();
  const { registrations, loading, error, refresh } = useMyRegistrations();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/my-registrations');
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const handleCancel = async (eventId: string, eventName: string) => {
    if (!confirm(`Are you sure you want to cancel your registration for "${eventName}"?`)) {
      return;
    }

    try {
      await registrationsApi.cancel(eventId);
      refresh();
    } catch (err) {
      alert('Failed to cancel registration: ' + (err as Error).message);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Registrations</h1>

      {error && (
        <div className="bg-destructive/10 text-destructive p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border rounded-lg p-6 animate-pulse">
              <div className="h-6 bg-muted rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-muted rounded w-1/3"></div>
            </div>
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg mb-4">
            You haven&apos;t registered for any events yet
          </p>
          <Link
            href="/events"
            className="inline-block px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((registration) => (
            <div key={registration.eventId} className="border rounded-lg p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
                  <Link
                    href={`/events/${registration.eventId}`}
                    className="text-xl font-semibold hover:text-primary"
                  >
                    {registration.event?.name || 'Event'}
                  </Link>

                  {registration.event && (
                    <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span>📅</span>
                        <span>{formatShortDate(registration.event.eventDate)}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span>📍</span>
                        <span>{registration.event.location}</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span>Registered:</span>
                        <span>{formatShortDate(registration.registrationDate)}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Link
                    href={`/events/${registration.eventId}`}
                    className="px-4 py-2 border rounded-md hover:bg-accent text-sm"
                  >
                    View Event
                  </Link>
                  <button
                    onClick={() =>
                      handleCancel(registration.eventId, registration.event?.name || 'this event')
                    }
                    className="px-4 py-2 border border-destructive text-destructive rounded-md hover:bg-destructive/10 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
