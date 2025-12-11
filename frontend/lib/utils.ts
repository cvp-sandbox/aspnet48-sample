import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isEventFull(event: { maxAttendees: number; registrationCount: number }): boolean {
  return event.maxAttendees > 0 && event.registrationCount >= event.maxAttendees;
}

export function getAvailableSpots(event: { maxAttendees: number; registrationCount: number }): number | null {
  if (event.maxAttendees === 0) return null; // Unlimited
  return Math.max(0, event.maxAttendees - event.registrationCount);
}
