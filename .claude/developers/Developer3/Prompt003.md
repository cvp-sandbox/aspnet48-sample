# Task: Event UI Components Implementation

## Context
You are Developer3 working on the Event Registration System migration. The Auth UI components have been merged (PR #9). Now we need to implement the event-related UI components and pages.

## Prerequisites
- Next.js 14 with App Router is set up
- Auth UI (login, register, password reset) is complete
- AuthProvider and useAuth hook are available
- Amplify is configured for Cognito integration
- Tailwind CSS is configured

## Your Task
Implement the event listing, event details, and event management pages with their components.

## Branch
Create and work on branch: `feature/event-ui`

## Files to Create

### 1. API Client (`frontend/lib/api.ts`)
```typescript
// Create API client with auth token handling
// - Automatically includes Authorization header
// - Base URL from environment variable
// - Error handling with proper types

export const api = {
  events: {
    list: (params?) => Promise<PaginatedEvents>,
    get: (eventId: string) => Promise<Event>,
    create: (data: CreateEventInput) => Promise<Event>,
    update: (eventId: string, data: UpdateEventInput) => Promise<Event>,
    delete: (eventId: string) => Promise<void>,
    getMyEvents: () => Promise<Event[]>,
  },
  registrations: {
    register: (eventId: string) => Promise<Registration>,
    cancel: (eventId: string) => Promise<void>,
    getMyRegistrations: () => Promise<RegistrationWithEvent[]>,
    getEventRegistrations: (eventId: string) => Promise<Registration[]>,
  },
};
```

### 2. Event Components (`frontend/components/events/`)

**EventCard.tsx**
- Display event summary in card format
- Show name, date, location, registration status
- Show capacity (X/Y registered or Unlimited)
- Link to event details page

**EventGrid.tsx**
- Grid layout for event cards
- Loading skeleton state
- Empty state message

**EventForm.tsx**
- Reusable form for create/edit
- Fields: name, description, eventDate, location, maxAttendees
- Date picker for eventDate (must be future)
- Validation with error messages
- Submit and cancel buttons

**RegistrationButton.tsx**
- Register/Cancel registration button
- Shows current registration status
- Loading state during action
- Success/error toast notifications
- Disabled if event is full (and not registered)

### 3. Event Pages (`frontend/app/events/`)

**page.tsx** - `/events` (Event Listing)
- Display all events in grid
- Client-side pagination (Load More button)
- Show loading state
- Protected route (requires auth)

**[eventId]/page.tsx** - `/events/[eventId]` (Event Details)
- Full event information
- Registration button
- Show registration count / capacity
- Edit/Delete buttons (if creator or admin)
- Back to events link

**create/page.tsx** - `/events/create` (Create Event)
- EventForm in create mode
- Redirect to event details on success
- Requires Organizer or Admin role
- Show "unauthorized" if wrong role

**[eventId]/edit/page.tsx** - `/events/[eventId]/edit` (Edit Event)
- EventForm in edit mode with pre-filled data
- Requires creator or Admin
- Redirect to event details on success
- Delete button with confirmation

### 4. My Events & Registrations

**`frontend/app/my-events/page.tsx`**
- List events created by current user
- Requires Organizer or Admin role
- Quick links to edit each event
- Show registration count for each

**`frontend/app/my-registrations/page.tsx`**
- List user's registrations
- Show event details for each
- Cancel registration button
- Link to event details

### 5. Hooks (`frontend/hooks/`)

**useEvents.ts**
```typescript
// Custom hook for event data
export function useEvents() {
  // Return events list, loading state, error, pagination
}

export function useEvent(eventId: string) {
  // Return single event, loading, error
}

export function useMyEvents() {
  // Return user's created events
}
```

**useRegistrations.ts**
```typescript
export function useMyRegistrations() {
  // Return user's registrations
}

export function useRegistration(eventId: string) {
  // Return registration status for specific event
  // Includes register/cancel functions
}
```

### 6. Update Types (`frontend/types/index.ts`)
Add or update these types:
```typescript
export interface Event {
  eventId: string;
  name: string;
  description?: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
  registrationCount: number;
  createdBy: string;
  createdAt: string;
}

export interface Registration {
  eventId: string;
  userId: string;
  userEmail?: string;
  registrationDate: string;
}

export interface RegistrationWithEvent extends Registration {
  event: Event;
}
```

## UI/UX Requirements

### Event Card Layout
```
┌─────────────────────────────┐
│ Event Name                  │
│ 📅 June 15, 2025           │
│ 📍 Convention Center        │
│                             │
│ 👥 45/100 registered        │
│     [View Details →]        │
└─────────────────────────────┘
```

### Event Details Page
```
← Back to Events

Event Name
═══════════════════════════════

📅 Saturday, June 15, 2025 at 9:00 AM
📍 Convention Center, Main Hall

Description text here...

──────────────────────────────
👥 Registrations: 45/100

[Register for Event] or [Cancel Registration]

(If creator/admin)
[Edit Event] [Delete Event]
```

### Protected Routes
- `/events` - Any authenticated user
- `/events/create` - Organizer or Admin only
- `/events/[id]/edit` - Creator or Admin only
- `/my-events` - Organizer or Admin only
- `/my-registrations` - Any authenticated user

## Success Criteria
1. API client with proper auth header handling
2. All event components created with proper TypeScript types
3. All pages working with proper routing
4. Role-based access control on pages
5. Loading and error states handled
6. Responsive design (mobile-friendly)
7. Build succeeds (`npm run build`)
8. Lint passes (`npm run lint`)

## Testing Your Work
```bash
cd frontend
npm run build
npm run lint
npm run dev  # Manual testing at localhost:3000
```

## Deliverables
1. Commit your changes with message: `feat: implement event UI components and pages`
2. Push to `feature/event-ui` branch
3. Create Pull Request to `ai-working` branch with:
   - Screenshots or description of each page
   - List of components created
   - Any UI/UX decisions made

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
