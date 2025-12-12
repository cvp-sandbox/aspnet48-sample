import { eventRepository } from '../repositories/eventRepository';
import { registrationRepository } from '../repositories/registrationRepository';
import { Registration } from '../types';

export interface RegistrationWithEvent extends Registration {
  eventName: string;
  eventDate: string;
  location: string;
}

export const registrationService = {
  /**
   * Register user for an event
   * Business rules:
   * - Cannot register for same event twice
   * - Cannot register if event is at full capacity (unless maxAttendees = 0)
   */
  async register(userId: string, userEmail: string, eventId: string): Promise<Registration> {
    // Get event details
    const event = await eventRepository.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // Check if user is already registered
    const isRegistered = await registrationRepository.isUserRegistered(eventId, userId);
    if (isRegistered) {
      throw new Error('You are already registered for this event.');
    }

    // Check capacity (maxAttendees = 0 means unlimited)
    if (event.maxAttendees > 0 && event.registrationCount >= event.maxAttendees) {
      throw new Error('This event is already at full capacity.');
    }

    // Create registration (atomic operation with count increment)
    return registrationRepository.createRegistration(eventId, userId, userEmail);
  },

  /**
   * Cancel user's registration for an event
   */
  async cancelRegistration(userId: string, eventId: string): Promise<void> {
    // Verify user is registered
    const isRegistered = await registrationRepository.isUserRegistered(eventId, userId);
    if (!isRegistered) {
      throw new Error('You are not registered for this event.');
    }

    // Delete registration (atomic operation with count decrement)
    await registrationRepository.deleteRegistration(eventId, userId);
  },

  /**
   * Get user's registrations with event details
   */
  async getMyRegistrations(userId: string): Promise<RegistrationWithEvent[]> {
    // Get user's registrations
    const registrations = await registrationRepository.getUserRegistrations(userId);

    // Fetch event details for each registration
    const registrationsWithEvents: RegistrationWithEvent[] = [];

    for (const registration of registrations) {
      const event = await eventRepository.getEventById(registration.eventId);
      if (event) {
        registrationsWithEvents.push({
          eventId: registration.eventId,
          userId: registration.userId,
          userEmail: registration.userEmail || '',
          registrationDate: registration.registrationDate,
          eventName: event.name,
          eventDate: event.eventDate,
          location: event.location,
        });
      }
    }

    // Sort by registration date (newest first)
    return registrationsWithEvents.sort(
      (a, b) => new Date(b.registrationDate).getTime() - new Date(a.registrationDate).getTime()
    );
  },

  /**
   * Get all registrations for an event
   * Only accessible by event creator or Admin
   */
  async getEventRegistrations(userId: string, eventId: string, isAdmin: boolean): Promise<Registration[]> {
    // Get event to check ownership
    const event = await eventRepository.getEventById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // Check authorization
    if (!isAdmin && event.createdBy !== userId) {
      throw new Error('You do not have permission to view registrations for this event.');
    }

    // Return registrations
    return registrationRepository.getEventRegistrations(eventId);
  },
};
