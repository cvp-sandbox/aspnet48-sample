# Task: Admin UI Components Implementation

## Context
You are Developer3 working on the Event Registration System migration. The Event UI has been merged (PR #11). Now we need to implement the Admin dashboard for user and role management.

## Prerequisites
- Auth UI and Event UI are complete
- useAuth hook provides isAdmin() check
- API client structure is in place
- Tailwind CSS and component patterns established

## Your Task
Implement the Admin dashboard pages for user management and role assignment.

## Branch
Create and work on branch: `feature/admin-ui`

## Files to Create

### 1. Admin API Client (`frontend/lib/api.ts` - update)

Add admin endpoints to the existing API client:
```typescript
admin: {
  listUsers: (params?) => Promise<PaginatedUsers>,
  getUser: (userId: string) => Promise<User>,
  addRole: (userId: string, role: UserRole) => Promise<void>,
  removeRole: (userId: string, role: UserRole) => Promise<void>,
}
```

### 2. Admin Components (`frontend/components/admin/`)

**UserTable.tsx**
- Table displaying all users
- Columns: Email, Username, Roles, Actions
- Role badges with colors (Admin=red, Organizer=blue, User=green)
- "Manage" button linking to user detail page
- Loading skeleton state
- Pagination support

**RoleManager.tsx**
- Component for managing a single user's roles
- Display current roles as badges
- Add role dropdown (only shows roles user doesn't have)
- Remove role buttons (X on each badge)
- Confirmation dialog for role removal
- Warning when removing Admin role
- Disabled state when processing

**UserCard.tsx**
- Card showing user details
- Email, username, created date
- Current roles with RoleManager
- Back to users list link

### 3. Admin Pages (`frontend/app/admin/`)

**page.tsx** - `/admin` (Admin Dashboard)
- Protected route (Admin only)
- Overview statistics (total users, by role)
- Quick links to user management
- Redirect to login if not authenticated
- Show "Access Denied" if not Admin

**users/page.tsx** - `/admin/users` (User List)
- Protected route (Admin only)
- UserTable component
- Search/filter by email (optional)
- Pagination
- "Back to Dashboard" link

**users/[userId]/page.tsx** - `/admin/users/[userId]` (User Detail)
- Protected route (Admin only)
- UserCard with full details
- RoleManager for role assignment
- Back to user list link
- 404 handling for invalid userId

### 4. Admin Hooks (`frontend/hooks/useAdmin.ts`)

```typescript
export function useUsers() {
  // Fetch paginated user list
  // Return: users, loading, error, loadMore, refresh
}

export function useUser(userId: string) {
  // Fetch single user details
  // Return: user, loading, error, refresh
}

export function useRoleManagement(userId: string) {
  // Manage roles for a user
  // Return: addRole, removeRole, loading
}
```

### 5. Update Types (`frontend/types/index.ts`)

```typescript
export interface UserWithRoles {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
  createdAt: string;
}

export interface PaginatedUsers {
  users: UserWithRoles[];
  count: number;
  nextToken?: string;
}
```

## UI/UX Requirements

### Admin Dashboard Layout
```
Admin Dashboard
═══════════════════════════════════════

📊 Overview
┌─────────────┬─────────────┬─────────────┐
│ Total Users │   Admins    │  Organizers │
│     42      │      3      │     12      │
└─────────────┴─────────────┴─────────────┘

Quick Actions
[Manage Users →]
```

### User Table Layout
```
Users
═══════════════════════════════════════

┌──────────────────┬───────────┬─────────────────┬─────────┐
│ Email            │ Username  │ Roles           │ Actions │
├──────────────────┼───────────┼─────────────────┼─────────┤
│ admin@test.com   │ admin     │ [Admin] [User]  │ [Manage]│
│ org@test.com     │ organizer │ [Organizer]     │ [Manage]│
│ user@test.com    │ user1     │ [User]          │ [Manage]│
└──────────────────┴───────────┴─────────────────┴─────────┘

[Load More]
```

### User Detail / Role Management
```
← Back to Users

User Details
═══════════════════════════════════════

📧 admin@example.com
👤 adminuser
📅 Joined: January 15, 2025

Roles
─────────────────────────────────────
[Admin ×] [User ×]

Add Role: [Select role ▼] [Add]
```

### Role Badge Colors
```css
Admin: bg-red-100 text-red-800
Organizer: bg-blue-100 text-blue-800
User: bg-green-100 text-green-800
```

### Protected Routes
- `/admin` - Admin only
- `/admin/users` - Admin only
- `/admin/users/[userId]` - Admin only

### Confirmation Dialogs
- Removing Admin role: "Warning: Removing Admin role will revoke administrative privileges. Continue?"
- Last Admin warning: "This is the last administrator. You cannot remove this role."

## Success Criteria
1. Admin API client methods added
2. All admin components created with proper TypeScript types
3. All admin pages working with proper routing
4. Admin-only access control on all pages
5. Role management with add/remove functionality
6. Proper error handling and loading states
7. Responsive design
8. Build succeeds (`npm run build`)
9. Lint passes (`npm run lint`)

## Testing Your Work
```bash
cd frontend
npm run build
npm run lint
npm run dev  # Manual testing at localhost:3000/admin
```

## Deliverables
1. Commit your changes with message: `feat: implement admin UI components and pages`
2. Push to `feature/admin-ui` branch
3. Create Pull Request to `ai-working` branch with:
   - Screenshots or description of admin pages
   - List of components created
   - Role management flow explanation

When complete, notify the Architect: `ARCHITECT TASK COMPLETED: Pull Request #<number>`
