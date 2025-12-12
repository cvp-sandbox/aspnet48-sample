import Link from 'next/link';
import { Event } from '@/types';
import { formatShortDate, isEventFull, getAvailableSpots } from '@/lib/utils';

interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const isFull = isEventFull(event);
  const availableSpots = getAvailableSpots(event);

  return (
    <div className="border rounded-lg p-6 hover:shadow-lg transition-shadow bg-card">
      <Link href={`/events/${event.eventId}`} className="block space-y-4">
        <h3 className="text-xl font-semibold text-card-foreground line-clamp-2">
          {event.name}
        </h3>

        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>📅</span>
            <span>{formatShortDate(event.eventDate)}</span>
          </div>

          <div className="flex items-center gap-2">
            <span>📍</span>
            <span className="line-clamp-1">{event.location}</span>
          </div>
        </div>

        <div className="pt-2 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <span>👥</span>
              {event.maxAttendees === 0 ? (
                <span className="text-muted-foreground">
                  {event.registrationCount} registered (Unlimited)
                </span>
              ) : (
                <span className={isFull ? 'text-destructive font-medium' : 'text-muted-foreground'}>
                  {event.registrationCount}/{event.maxAttendees} registered
                  {availableSpots !== null && availableSpots > 0 && (
                    <span className="text-primary ml-1">
                      ({availableSpots} spots left)
                    </span>
                  )}
                  {isFull && <span className="text-destructive ml-1">(Full)</span>}
                </span>
              )}
            </div>

            <span className="text-sm text-primary hover:underline">
              View Details →
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
