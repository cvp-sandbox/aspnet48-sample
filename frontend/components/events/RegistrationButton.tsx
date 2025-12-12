'use client';

import { useState } from 'react';
import { Event } from '@/types';
import { useRegistration } from '@/hooks/useRegistrations';
import { isEventFull } from '@/lib/utils';

interface RegistrationButtonProps {
  event: Event;
  onSuccess?: () => void;
}

export function RegistrationButton({ event, onSuccess }: RegistrationButtonProps) {
  const { isRegistered, loading, checking, register, cancel } = useRegistration(event.eventId);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isFull = isEventFull(event);

  const handleRegister = async () => {
    setMessage(null);
    const success = await register();
    if (success) {
      setMessage({ type: 'success', text: 'Successfully registered for event!' });
      onSuccess?.();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: 'Failed to register. Please try again.' });
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your registration?')) {
      return;
    }

    setMessage(null);
    const success = await cancel();
    if (success) {
      setMessage({ type: 'success', text: 'Registration cancelled successfully.' });
      onSuccess?.();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: 'Failed to cancel registration. Please try again.' });
    }
  };

  if (checking) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
        <span>Checking registration status...</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {message && (
        <div
          className={`text-sm p-3 rounded-md ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
              : 'bg-destructive/10 text-destructive'
          }`}
        >
          {message.text}
        </div>
      )}

      {isRegistered ? (
        <button
          onClick={handleCancel}
          disabled={loading}
          className="w-full sm:w-auto px-6 py-2 border border-destructive text-destructive rounded-md hover:bg-destructive/10 disabled:opacity-50"
        >
          {loading ? 'Cancelling...' : 'Cancel Registration'}
        </button>
      ) : (
        <button
          onClick={handleRegister}
          disabled={loading || (isFull && !isRegistered)}
          className="w-full sm:w-auto px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? 'Registering...' : isFull ? 'Event Full' : 'Register for Event'}
        </button>
      )}

      {isFull && !isRegistered && (
        <p className="text-sm text-destructive">
          This event has reached maximum capacity.
        </p>
      )}
    </div>
  );
}
