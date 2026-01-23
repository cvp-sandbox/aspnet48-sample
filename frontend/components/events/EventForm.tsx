'use client';

import { useState, FormEvent } from 'react';
import { CreateEventInput, Event } from '@/types';

interface EventFormProps {
  initialData?: Event;
  onSubmit: (data: CreateEventInput) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
}

export function EventForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel = 'Create Event',
}: EventFormProps) {
  const [formData, setFormData] = useState<CreateEventInput>({
    name: initialData?.name || '',
    description: initialData?.description || '',
    eventDate: initialData?.eventDate ? initialData.eventDate.split('T')[0] : '',
    location: initialData?.location || '',
    maxAttendees: initialData?.maxAttendees || 0,
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name.trim()) {
      setError('Event name is required');
      return;
    }

    if (!formData.eventDate) {
      setError('Event date is required');
      return;
    }

    const eventDate = new Date(formData.eventDate);
    const now = new Date();
    if (eventDate <= now) {
      setError('Event date must be in the future');
      return;
    }

    if (!formData.location.trim()) {
      setError('Location is required');
      return;
    }

    if (formData.maxAttendees < 0) {
      setError('Max attendees cannot be negative');
      return;
    }

    setIsSubmitting(true);
    try {
      // Convert datetime-local format to ISO 8601 format
      const submitData = {
        ...formData,
        eventDate: new Date(formData.eventDate).toISOString(),
      };
      await onSubmit(submitData);
    } catch (err) {
      setError((err as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {error && (
        <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium">
          Event Name *
        </label>
        <input
          id="name"
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Conference 2025"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Describe your event..."
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="eventDate" className="text-sm font-medium">
          Event Date *
        </label>
        <input
          id="eventDate"
          type="datetime-local"
          value={formData.eventDate}
          onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
          required
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <p className="text-xs text-muted-foreground">
          Event must be scheduled for a future date
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="location" className="text-sm font-medium">
          Location *
        </label>
        <input
          id="location"
          type="text"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          required
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Convention Center, Main Hall"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="maxAttendees" className="text-sm font-medium">
          Maximum Attendees
        </label>
        <input
          id="maxAttendees"
          type="number"
          value={formData.maxAttendees}
          onChange={(e) => setFormData({ ...formData, maxAttendees: parseInt(e.target.value) || 0 })}
          min="0"
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <p className="text-xs text-muted-foreground">
          Set to 0 for unlimited capacity
        </p>
      </div>

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-6 py-2 border rounded-md hover:bg-accent disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
