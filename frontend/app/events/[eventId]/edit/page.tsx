'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthContext } from '@/components/layout/AuthProvider';
import { useEvent } from '@/hooks/useEvents';
import { EventForm } from '@/components/events/EventForm';
import { eventsApi } from '@/lib/api';
import { CreateEventInput } from '@/types';

export default function EditEventPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.eventId as string;

  const { isAuthenticated, isLoading: authLoading, user, isAdmin } = useAuthContext();
  const { event, loading, error } = useEvent(eventId);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login?returnUrl=/events/' + eventId + '/edit');
    }
  }, [isAuthenticated, authLoading, router, eventId]);

  const isCreator = user?.userId === event?.createdBy;
  const canEdit = isCreator || isAdmin();

  useEffect(() => {
    if (!authLoading && isAuthenticated && event && !canEdit) {
      router.push(`/events/${eventId}`);
    }
  }, [isAuthenticated, authLoading, event, canEdit, router, eventId]);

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
          <div className="h-12 bg-muted rounded"></div>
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
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-destructive/10 text-destructive p-4 rounded-md">
          You do not have permission to edit this event.
        </div>
      </div>
    );
  }

  const handleSubmit = async (data: CreateEventInput) => {
    await eventsApi.update(eventId, data);
    router.push(`/events/${eventId}`);
  };

  const handleCancel = () => {
    router.push(`/events/${eventId}`);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Edit Event</h1>
      <EventForm
        initialData={event}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        submitLabel="Save Changes"
      />
    </div>
  );
}
