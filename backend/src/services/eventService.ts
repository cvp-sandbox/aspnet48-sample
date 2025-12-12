import { canManageEvent } from '../middleware/auth';
import {
  UpdateEventInput,
  eventRepository,
} from '../repositories/eventRepository';
import { Event, AuthContext } from '../types';

export interface CreateEventRequest {
  name: string;
  description?: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
}

export interface ListEventsParams {
  limit?: number;
}

export const eventService = {
  /**
   * Create a new event
   * Requires Organizer or Admin role
   */
  async createEvent(auth: AuthContext, input: CreateEventRequest): Promise<Event> {
    // Verify user has Organizer or Admin role
    const hasPermission = auth.roles.includes('Organizer') || auth.roles.includes('Admin');
    if (!hasPermission) {
      throw new Error('Only Organizers and Administrators can create events');
    }

    // Validate event date is in the future
    const eventDate = new Date(input.eventDate);
    const now = new Date();
    if (eventDate <= now) {
      throw new Error('Event date must be in the future');
    }

    // Create the event with the authenticated user as creator
    return eventRepository.createEvent({
      ...input,
      createdBy: auth.userId,
    });
  },

  /**
   * Get event by ID
   * Available to any authenticated user
   */
  async getEvent(eventId: string): Promise<Event> {
    const event = await eventRepository.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }
    return event;
  },

  /**
   * Update an event
   * Only creator or Admin can update
   */
  async updateEvent(auth: AuthContext, eventId: string, updates: UpdateEventInput): Promise<Event> {
    // Get the event to check ownership
    const event = await eventRepository.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // Check if user is authorized to update (creator or admin)
    if (!canManageEvent(auth, event.createdBy)) {
      throw new Error('Only the event creator or an Administrator can update this event');
    }

    // If updating event date, validate it's in the future
    if (updates.eventDate) {
      const newEventDate = new Date(updates.eventDate);
      const now = new Date();
      if (newEventDate <= now) {
        throw new Error('Event date must be in the future');
      }
    }

    return eventRepository.updateEvent(eventId, updates);
  },

  /**
   * Delete an event
   * Only creator or Admin can delete
   */
  async deleteEvent(auth: AuthContext, eventId: string): Promise<void> {
    // Get the event to check ownership
    const event = await eventRepository.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // Check if user is authorized to delete (creator or admin)
    if (!canManageEvent(auth, event.createdBy)) {
      throw new Error('Only the event creator or an Administrator can delete this event');
    }

    // TODO: Consider handling cascade delete of registrations
    // For now, just delete the event
    await eventRepository.deleteEvent(eventId);
  },

  /**
   * List all events
   * Available to any authenticated user
   */
  async listEvents(params: ListEventsParams): Promise<Event[]> {
    return eventRepository.listEvents(params.limit);
  },

  /**
   * Get events created by the authenticated user
   * Requires Organizer or Admin role
   */
  async getMyEvents(auth: AuthContext): Promise<Event[]> {
    // Verify user has Organizer or Admin role
    const hasPermission = auth.roles.includes('Organizer') || auth.roles.includes('Admin');
    if (!hasPermission) {
      throw new Error('Only Organizers and Administrators can view their created events');
    }

    return eventRepository.listEventsByCreator(auth.userId);
  },
};
