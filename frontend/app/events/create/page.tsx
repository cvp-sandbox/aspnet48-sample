'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { EventForm } from '@/components/events/EventForm';
import { eventsApi } from '@/lib/api';
import { CreateEventInput } from '@/types';

export default function CreateEventPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, isOrganizer, isAdmin } = useAuthContext();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/events/create');
    }
  }, [isAuthenticated, authLoading, router]);

  const canCreate = isOrganizer() || isAdmin();

  useEffect(() => {
    if (!authLoading && isAuthenticated && !canCreate) {
      router.push('/events');
    }
  }, [isAuthenticated, authLoading, canCreate, router]);

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!canCreate) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          You must be an Organizer or Admin to create events.
        </div>
      </div>
    );
  }

  const handleSubmit = async (data: CreateEventInput) => {
    const event = await eventsApi.create(data);
    router.push(`/events/${event.eventId}`);
  };

  const handleCancel = () => {
    router.push('/events');
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Create New Event</h1>
      <EventForm
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        submitLabel="Create Event"
      />
    </div>
  );
}
