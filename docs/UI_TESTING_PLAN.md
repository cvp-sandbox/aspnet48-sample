# UI Testing Plan - Event Registration System

This document provides a comprehensive UI testing plan to be executed via Playwright MCP.

## Test Environment

- **Frontend URL**: `http://localhost:3000` (development) or deployed Amplify URL
- **API URL**: `https://e5wnwzanlc.execute-api.us-east-1.amazonaws.com/dev`

## Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | alastair@aistrategy.bio | Password1 |
| Regular User | alastair@kiwis-in-dc.com | MyPassword456 |

---

## Test Execution Instructions

For each test case:
1. Use `browser_navigate` to go to the target URL
2. Use `browser_snapshot` to capture the accessibility tree and get element refs
3. Use element refs to interact with the page (`browser_click`, `browser_type`, `browser_fill_form`)
4. Use `browser_snapshot` again to verify results
5. Use `browser_take_screenshot` for visual evidence when needed

---

## Test Suite 1: Public Pages & Navigation

### TC-1.1: Home Page Access
**Preconditions**: Not logged in
**Steps**:
1. Navigate to `http://localhost:3000`
2. Take snapshot to verify page content
3. Verify home page displays:
   - Welcome message or hero section
   - Sign In / Sign Up options visible
   - Navigation menu present

**Expected**: Home page loads with authentication options visible

### TC-1.2: Navigation Menu (Unauthenticated)
**Preconditions**: Not logged in
**Steps**:
1. Navigate to home page
2. Take snapshot
3. Verify navigation contains:
   - Home link
   - Sign In link
   - Sign Up link

**Expected**: Limited navigation options for unauthenticated users

---

## Test Suite 2: User Authentication

### TC-2.1: Successful Login (Admin)
**Preconditions**: None
**Steps**:
1. Navigate to `http://localhost:3000`
2. Take snapshot, find Sign In button/link
3. Click Sign In to go to auth page
4. Take snapshot of login form
5. Fill form with:
   - Email: `alastair@aistrategy.bio`
   - Password: `Password1`
6. Click Sign In button
7. Wait for redirect
8. Take snapshot to verify logged in state

**Expected**:
- User is logged in successfully
- Redirected to home or events page
- Navigation shows user menu with admin options

### TC-2.2: Successful Login (Regular User)
**Preconditions**: None
**Steps**:
1. Navigate to `http://localhost:3000`
2. Click Sign In
3. Fill form with:
   - Email: `alastair@kiwis-in-dc.com`
   - Password: `MyPassword456`
4. Submit form
5. Verify logged in state

**Expected**: User is logged in, navigation updated

### TC-2.3: Login with Invalid Credentials
**Preconditions**: None
**Steps**:
1. Navigate to sign in page
2. Fill form with:
   - Email: `invalid@example.com`
   - Password: `wrongpassword`
3. Submit form
4. Take snapshot

**Expected**: Error message displayed, user remains on login page

### TC-2.4: User Logout
**Preconditions**: Logged in as any user
**Steps**:
1. Ensure logged in (run TC-2.1 or TC-2.2 first)
2. Take snapshot to find logout/sign out option
3. Click Sign Out
4. Take snapshot to verify logged out state

**Expected**:
- User is logged out
- Navigation shows Sign In option again
- Protected pages no longer accessible

### TC-2.5: Access Protected Page When Not Logged In
**Preconditions**: Not logged in
**Steps**:
1. Clear session/ensure logged out
2. Navigate directly to `http://localhost:3000/events`
3. Take snapshot

**Expected**: Redirected to sign in page or shown authentication prompt

---

## Test Suite 3: Event Browsing (User Role)

### TC-3.1: View Events List
**Preconditions**: Logged in as regular user
**Steps**:
1. Login as `alastair@kiwis-in-dc.com`
2. Navigate to `http://localhost:3000/events`
3. Take snapshot

**Expected**:
- Events page loads
- List of events displayed (if any exist)
- Each event shows name, date, location

### TC-3.2: View Event Details
**Preconditions**: Logged in, at least one event exists
**Steps**:
1. Navigate to events list
2. Take snapshot, find an event card/link
3. Click on an event to view details
4. Take snapshot of event details page

**Expected**:
- Event detail page shows:
  - Event name
  - Description
  - Date and time
  - Location
  - Capacity/registration info
  - Register button (if not already registered)

### TC-3.3: Empty Events List
**Preconditions**: Logged in, no events in system
**Steps**:
1. Navigate to events page
2. Take snapshot

**Expected**: Message indicating no events available or empty state UI

---

## Test Suite 4: Event Registration (User Role)

### TC-4.1: Register for an Event
**Preconditions**: Logged in as regular user, event exists with available capacity
**Steps**:
1. Login as `alastair@kiwis-in-dc.com`
2. Navigate to an event details page
3. Take snapshot, verify Register button is visible
4. Click Register button
5. Take snapshot to verify registration

**Expected**:
- Success message displayed
- Button changes to "Cancel Registration" or similar
- Registration count increases

### TC-4.2: Cancel Event Registration
**Preconditions**: Logged in, registered for an event
**Steps**:
1. Navigate to event you're registered for
2. Take snapshot, find Cancel Registration button
3. Click Cancel Registration
4. Handle confirmation dialog if present
5. Take snapshot

**Expected**:
- Registration canceled successfully
- Success message displayed
- Button changes back to "Register"

### TC-4.3: View My Registrations
**Preconditions**: Logged in, registered for at least one event
**Steps**:
1. Login as regular user
2. Navigate to `http://localhost:3000/my-registrations`
3. Take snapshot

**Expected**:
- List of events user is registered for
- Each shows event details and registration date
- Option to cancel registration

### TC-4.4: My Registrations - Empty State
**Preconditions**: Logged in, not registered for any events
**Steps**:
1. Cancel all registrations first
2. Navigate to My Registrations
3. Take snapshot

**Expected**: Empty state message displayed

---

## Test Suite 5: Event Management (Admin Role)

### TC-5.1: Create New Event
**Preconditions**: Logged in as admin
**Steps**:
1. Login as `alastair@aistrategy.bio`
2. Navigate to create event page (find via nav or `http://localhost:3000/events/new`)
3. Take snapshot of create form
4. Fill form:
   - Name: "Test Event - Playwright"
   - Description: "This is a test event created via Playwright MCP"
   - Date: (future date)
   - Location: "Test Venue"
   - Max Attendees: 50
5. Submit form
6. Take snapshot of result

**Expected**:
- Event created successfully
- Redirected to event details or events list
- New event appears in list

### TC-5.2: Create Event with Unlimited Capacity
**Preconditions**: Logged in as admin
**Steps**:
1. Navigate to create event page
2. Fill form with Max Attendees: 0 or leave blank
3. Submit form

**Expected**: Event created with unlimited capacity

### TC-5.3: Edit Event
**Preconditions**: Logged in as admin, test event exists
**Steps**:
1. Navigate to event details for an existing event
2. Take snapshot, find Edit button
3. Click Edit
4. Take snapshot of edit form
5. Modify event name: "Test Event - Updated"
6. Submit changes
7. Take snapshot

**Expected**:
- Edit form shows current values
- Changes saved successfully
- Event details page shows updated information

### TC-5.4: Delete Event
**Preconditions**: Logged in as admin, test event exists
**Steps**:
1. Navigate to event details
2. Find Delete button
3. Click Delete
4. Handle confirmation dialog (`browser_handle_dialog`)
5. Take snapshot

**Expected**:
- Event deleted
- Redirected to events list
- Event no longer appears

### TC-5.5: View My Events (Created Events)
**Preconditions**: Logged in as admin, has created events
**Steps**:
1. Navigate to `http://localhost:3000/my-events`
2. Take snapshot

**Expected**:
- List of events created by current user
- Edit/Delete options available for each

---

## Test Suite 6: User Administration (Admin Only)

### TC-6.1: Access Admin Dashboard
**Preconditions**: Logged in as admin
**Steps**:
1. Login as `alastair@aistrategy.bio`
2. Find Admin link in navigation
3. Click Admin
4. Take snapshot

**Expected**: Admin dashboard accessible with user management options

### TC-6.2: View All Users
**Preconditions**: Logged in as admin
**Steps**:
1. Navigate to admin/users page
2. Take snapshot

**Expected**:
- List of all users in system
- Shows email/username for each
- Role management options visible

### TC-6.3: Admin Access Denied (Regular User)
**Preconditions**: Logged in as regular user
**Steps**:
1. Login as `alastair@kiwis-in-dc.com`
2. Try to navigate to `http://localhost:3000/admin`
3. Take snapshot

**Expected**:
- Access denied/forbidden message
- Or redirected away from admin area

### TC-6.4: View User Roles
**Preconditions**: Logged in as admin
**Steps**:
1. Navigate to user management
2. Click on a user to view details
3. Take snapshot

**Expected**: User's current roles displayed

### TC-6.5: Add Organizer Role to User
**Preconditions**: Logged in as admin, regular user exists
**Steps**:
1. Navigate to user management
2. Find regular user (`alastair@kiwis-in-dc.com`)
3. Click to manage roles
4. Add "Organizer" role
5. Take snapshot

**Expected**:
- Role added successfully
- Success message displayed
- User now has Organizer role

### TC-6.6: Remove Role from User
**Preconditions**: Logged in as admin, user has Organizer role
**Steps**:
1. Navigate to user management
2. Find user with Organizer role
3. Remove Organizer role
4. Take snapshot

**Expected**:
- Role removed successfully
- Success message displayed

---

## Test Suite 7: Role-Based Access Control

### TC-7.1: Regular User Cannot Create Events
**Preconditions**: Logged in as regular user (without Organizer role)
**Steps**:
1. Login as `alastair@kiwis-in-dc.com`
2. Try to navigate to create event page
3. Take snapshot

**Expected**: Access denied or create event option not visible

### TC-7.2: Organizer Can Create Events
**Preconditions**: User has Organizer role (add via TC-6.5 first)
**Steps**:
1. Login as user with Organizer role
2. Navigate to create event
3. Verify form is accessible
4. Take snapshot

**Expected**: Create event form accessible

### TC-7.3: Organizer Cannot Edit Others' Events
**Preconditions**: Logged in as organizer, another user's event exists
**Steps**:
1. Login as organizer
2. Navigate to event created by admin
3. Take snapshot

**Expected**: Edit/Delete buttons not visible or disabled

### TC-7.4: Admin Can Edit Any Event
**Preconditions**: Logged in as admin
**Steps**:
1. Login as `alastair@aistrategy.bio`
2. Navigate to any event
3. Verify Edit button visible
4. Take snapshot

**Expected**: Admin can see Edit option for all events

---

## Test Suite 8: Form Validation

### TC-8.1: Create Event - Required Fields
**Preconditions**: Logged in as admin
**Steps**:
1. Navigate to create event
2. Submit empty form
3. Take snapshot

**Expected**: Validation errors shown for required fields

### TC-8.2: Create Event - Invalid Date
**Preconditions**: Logged in as admin
**Steps**:
1. Navigate to create event
2. Enter past date
3. Submit form
4. Take snapshot

**Expected**: Validation error for date field

### TC-8.3: Login - Invalid Email Format
**Preconditions**: None
**Steps**:
1. Navigate to sign in
2. Enter invalid email format: "notanemail"
3. Enter password
4. Submit
5. Take snapshot

**Expected**: Email validation error displayed

---

## Test Suite 9: Responsive Design

### TC-9.1: Mobile View - Navigation
**Preconditions**: None
**Steps**:
1. Resize browser to mobile: `browser_resize` with width: 375, height: 667
2. Navigate to home page
3. Take snapshot
4. Look for hamburger menu or mobile nav

**Expected**: Mobile-friendly navigation displayed

### TC-9.2: Mobile View - Events List
**Preconditions**: Logged in
**Steps**:
1. Resize to mobile dimensions
2. Navigate to events
3. Take snapshot

**Expected**: Events display in mobile-friendly layout

### TC-9.3: Tablet View
**Preconditions**: None
**Steps**:
1. Resize browser: width: 768, height: 1024
2. Navigate through key pages
3. Take snapshots

**Expected**: Tablet-appropriate layout

---

## Test Suite 10: Error Handling

### TC-10.1: 404 Page
**Preconditions**: None
**Steps**:
1. Navigate to non-existent page: `http://localhost:3000/nonexistent`
2. Take snapshot

**Expected**: Custom 404 page displayed with navigation back to home

### TC-10.2: Network Error Handling
**Preconditions**: Logged in
**Steps**:
1. Take action that requires API (e.g., register for event)
2. Observe error handling if API fails

**Expected**: User-friendly error message displayed

---

## Test Execution Checklist

### Pre-Test Setup
- [ ] Frontend running at localhost:3000
- [ ] Both test accounts exist and are accessible
- [ ] At least one event exists in the system

### Test Account Preparation
- [ ] Verify admin account has Admin role
- [ ] Verify regular user has only User role initially

### Execution Order
1. Run Suite 1 (Public Pages) first to verify basic functionality
2. Run Suite 2 (Authentication) to establish login capability
3. Run remaining suites in order
4. Run Suite 6 (Admin) to set up roles for Suite 7
5. Run Suite 7 (RBAC) after roles are configured

### Post-Test Cleanup
- [ ] Remove test events created during testing
- [ ] Reset user roles to original state if changed
- [ ] Sign out of all sessions

---

## Playwright MCP Command Reference

```
# Start testing session
browser_navigate url="http://localhost:3000"

# Get page state
browser_snapshot

# Take visual screenshot
browser_take_screenshot filename="test-evidence.png"

# Interact with elements (use refs from snapshot)
browser_click element="Sign In button" ref="[ref-from-snapshot]"
browser_type element="Email input" ref="[ref-from-snapshot]" text="user@example.com"
browser_fill_form fields=[{"name": "Email", "type": "textbox", "ref": "[ref]", "value": "test"}]

# Handle dialogs
browser_handle_dialog accept=true

# Resize for responsive testing
browser_resize width=375 height=667

# Wait for conditions
browser_wait_for text="Success"
browser_wait_for time=2

# Debug
browser_console_messages
browser_network_requests

# Cleanup
browser_close
```
