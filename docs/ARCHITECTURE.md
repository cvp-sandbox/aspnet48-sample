# Architecture Documentation: Event Registration System Migration

## Executive Summary

This document outlines the architecture for migrating the Event Registration System from a Windows-centric ASP.NET MVC 5 (.NET Framework 4.8) application with SQLite to a modern, serverless architecture using AWS services with Node.js backend and React/Next.js frontend.

---

## 1. Current State Architecture

### Technology Stack (Legacy)
| Layer | Technology |
|-------|------------|
| **Runtime** | .NET Framework 4.8 |
| **Web Framework** | ASP.NET MVC 5.3.0 |
| **Database** | SQLite |
| **Data Access** | Dapper 2.1.66 (micro-ORM) |
| **Authentication** | ASP.NET Identity 2.2.4 (custom SQLite provider) |
| **Dependency Injection** | Unity 5.11.1 |
| **Frontend** | Razor Views, Bootstrap 5.3.3, jQuery 3.7.1 |
| **Hosting** | IIS Express / IIS on Windows |

### Current Data Model

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   AspNetUsers   │     │     Events      │     │  Registrations  │
├─────────────────┤     ├─────────────────┤     ├─────────────────┤
│ Id (PK, GUID)   │────▶│ EventId (PK)    │◀────│ RegistrationId  │
│ UserName        │     │ Name            │     │ EventId (FK)    │
│ Email           │     │ Description     │     │ UserId (FK)     │
│ PasswordHash    │     │ EventDate       │     │ RegistrationDate│
│ SecurityStamp   │     │ Location        │     └─────────────────┘
│ TwoFactorEnabled│     │ MaxAttendees    │
│ LockoutEnabled  │     │ CreatedBy (FK)  │
│ AccessFailedCnt │     │ CreatedDate     │
└─────────────────┘     └─────────────────┘
        │
        │ 1:N
        ▼
┌─────────────────┐     ┌─────────────────┐
│   UserRoles     │────▶│     Roles       │
├─────────────────┤     ├─────────────────┤
│ UserRoleId (PK) │     │ RoleId (PK)     │
│ UserId (FK)     │     │ Name (UNIQUE)   │
│ RoleId (FK)     │     │ - Admin         │
└─────────────────┘     │ - Organizer     │
                        │ - User          │
                        └─────────────────┘
```

---

## 2. Target State Architecture

### Technology Stack (Modern)
| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 14+ (React 18) with App Router |
| **UI Components** | Tailwind CSS + shadcn/ui |
| **Backend API** | AWS Lambda (Node.js 20.x) |
| **API Gateway** | AWS API Gateway (REST API) |
| **Database** | Amazon DynamoDB |
| **Authentication** | Amazon Cognito |
| **Hosting (Frontend)** | AWS Amplify Hosting |
| **Security** | AWS WAF |
| **Infrastructure** | AWS CDK (TypeScript) |

### AWS Architecture Diagram

```
                                    ┌──────────────────────────────────────────────────────────┐
                                    │                        AWS Cloud                          │
                                    │                                                          │
┌──────────┐    HTTPS    ┌─────────┴──────────┐                                               │
│  Client  │────────────▶│    AWS WAF         │                                               │
│ (Browser)│             │  (Web App Firewall)│                                               │
└──────────┘             └─────────┬──────────┘                                               │
                                   │                                                          │
                    ┌──────────────┴──────────────┐                                           │
                    │                             │                                           │
           ┌────────▼────────┐          ┌────────▼────────┐                                   │
           │  AWS Amplify    │          │  API Gateway    │                                   │
           │    Hosting      │          │   (REST API)    │                                   │
           │                 │          │                 │                                   │
           │  Next.js SSR    │          │  /api/*         │                                   │
           │  Static Assets  │          │  endpoints      │                                   │
           └─────────────────┘          └────────┬────────┘                                   │
                                                 │                                            │
                                    ┌────────────┴────────────┐                               │
                                    │                         │                               │
                           ┌────────▼────────┐      ┌────────▼────────┐                       │
                           │   Cognito       │      │  Lambda         │                       │
                           │   Authorizer    │      │  Functions      │                       │
                           │                 │      │                 │                       │
                           │  JWT Validation │      │  - Events API   │                       │
                           └────────┬────────┘      │  - Registrations│                       │
                                    │               │  - Admin API    │                       │
                           ┌────────▼────────┐      └────────┬────────┘                       │
                           │  Amazon Cognito │               │                                │
                           │   User Pool     │               │                                │
                           │                 │      ┌────────▼────────┐                       │
                           │  - User Signup  │      │    DynamoDB     │                       │
                           │  - User Signin  │      │                 │                       │
                           │  - Groups/Roles │      │  - Users Table  │                       │
                           │  - MFA Support  │      │  - Events Table │                       │
                           └─────────────────┘      │  - Registrations│                       │
                                                    └─────────────────┘                       │
                                    │                                                         │
                                    └─────────────────────────────────────────────────────────┘
```

---

## 3. DynamoDB Data Model

### Design Philosophy

DynamoDB requires a different approach than relational databases. We use **single-table design** with composite keys and Global Secondary Indexes (GSIs) to support all access patterns.

### Table: `EventSystem`

| Partition Key (PK) | Sort Key (SK) | Attributes | Access Pattern |
|-------------------|---------------|------------|----------------|
| `USER#<userId>` | `PROFILE` | email, roles[], createdAt | Get user profile |
| `USER#<userId>` | `REG#<eventId>` | registrationDate | Get user's registrations |
| `EVENT#<eventId>` | `METADATA` | name, description, date, location, maxAttendees, createdBy, createdAt, registrationCount | Get event details |
| `EVENT#<eventId>` | `REG#<userId>` | registrationDate, userEmail | Get event registrations |

### Global Secondary Indexes (GSIs)

**GSI1: EventsByDate**
- PK: `GSI1PK` = "EVENTS"
- SK: `GSI1SK` = `<eventDate>#<eventId>`
- Purpose: List all events ordered by date

**GSI2: EventsByCreator**
- PK: `GSI2PK` = `USER#<userId>`
- SK: `GSI2SK` = `EVENT#<eventId>`
- Purpose: Get events created by a user ("My Events")

**GSI3: UserByEmail**
- PK: `email`
- SK: `PK`
- Purpose: Look up user by email (for Cognito sync)

### Key Design Decisions

1. **Denormalized Registration Count**: Stored on event metadata, updated atomically with registrations using DynamoDB transactions
2. **Composite Sort Keys**: Enable efficient range queries (e.g., all registrations for an event)
3. **Role Storage**: Stored as a list attribute on user profile (Cognito groups are source of truth)
4. **Event IDs**: Generated using ULID (time-sortable unique IDs) instead of auto-increment

---

## 4. Authentication & Authorization

### Amazon Cognito Configuration

```
┌─────────────────────────────────────────────────────────────┐
│                     Cognito User Pool                       │
├─────────────────────────────────────────────────────────────┤
│  User Attributes:                                           │
│    - email (required, verified)                             │
│    - preferred_username                                     │
│    - custom:roles (string, comma-separated)                 │
│                                                             │
│  Groups (Roles):                                            │
│    - Admin                                                  │
│    - Organizer                                              │
│    - User                                                   │
│                                                             │
│  Password Policy:                                           │
│    - Minimum 6 characters                                   │
│    - Require lowercase, number                              │
│                                                             │
│  MFA: Optional (SMS/TOTP)                                   │
│                                                             │
│  Triggers:                                                  │
│    - Post Confirmation: Assign "User" group                 │
│    - Pre Token Generation: Add roles to claims              │
└─────────────────────────────────────────────────────────────┘
```

### Authorization Flow

```
1. User signs in via Cognito → receives JWT (ID Token + Access Token)
2. Frontend includes Access Token in Authorization header
3. API Gateway validates token via Cognito Authorizer
4. Lambda receives decoded claims including user ID and groups
5. Lambda enforces role-based access control
```

### Role Mapping (Legacy → Modern)

| ASP.NET Role | Cognito Group | Permissions |
|--------------|---------------|-------------|
| User | User | Browse events, register, cancel registration |
| Organizer | Organizer | Create events, edit/delete own events |
| Admin | Admin | Manage all events, manage users, assign roles |

### First User Admin Logic

Implemented via Lambda trigger:
- On user confirmation, check if User Pool is empty
- If first user, add to both "Admin" and "User" groups
- Otherwise, add to "User" group only

---

## 5. API Design

### REST API Endpoints

```
BASE URL: https://api.{domain}/v1

Authentication:
  POST   /auth/signup              # Register new user
  POST   /auth/signin              # Login
  POST   /auth/signout             # Logout
  POST   /auth/refresh             # Refresh tokens
  POST   /auth/forgot-password     # Initiate password reset
  POST   /auth/reset-password      # Complete password reset
  POST   /auth/change-password     # Change password (authenticated)

Events:
  GET    /events                   # List all events (paginated)
  GET    /events/:eventId          # Get event details
  POST   /events                   # Create event [Organizer, Admin]
  PUT    /events/:eventId          # Update event [Creator, Admin]
  DELETE /events/:eventId          # Delete event [Creator, Admin]
  GET    /events/my-events         # Get events created by user [Organizer, Admin]

Registrations:
  POST   /events/:eventId/register     # Register for event
  DELETE /events/:eventId/register     # Cancel registration
  GET    /registrations                # Get user's registrations
  GET    /events/:eventId/registrations # Get event's registrations [Creator, Admin]

Admin:
  GET    /admin/users              # List all users [Admin]
  GET    /admin/users/:userId      # Get user details [Admin]
  POST   /admin/users/:userId/roles # Add role [Admin]
  DELETE /admin/users/:userId/roles/:role # Remove role [Admin]
```

### Request/Response Examples

**Create Event**
```json
POST /events
Authorization: Bearer <access_token>

{
  "name": "Tech Conference 2025",
  "description": "Annual technology conference",
  "eventDate": "2025-06-15T09:00:00Z",
  "location": "Convention Center",
  "maxAttendees": 500
}

Response 201:
{
  "eventId": "01HXK5JQWV...",
  "name": "Tech Conference 2025",
  "description": "Annual technology conference",
  "eventDate": "2025-06-15T09:00:00Z",
  "location": "Convention Center",
  "maxAttendees": 500,
  "registrationCount": 0,
  "createdBy": "user-uuid",
  "createdAt": "2025-01-15T10:30:00Z"
}
```

**Register for Event**
```json
POST /events/01HXK5JQWV.../register
Authorization: Bearer <access_token>

Response 200:
{
  "message": "You have successfully registered for this event.",
  "registration": {
    "eventId": "01HXK5JQWV...",
    "userId": "user-uuid",
    "registrationDate": "2025-01-15T10:35:00Z"
  }
}

Response 409 (already registered):
{
  "error": "You are already registered for this event."
}

Response 409 (full capacity):
{
  "error": "This event is already at full capacity."
}
```

---

## 6. Frontend Architecture

### Next.js App Structure

```
frontend/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout with providers
│   ├── page.tsx                  # Home page
│   ├── about/page.tsx
│   ├── contact/page.tsx
│   ├── events/
│   │   ├── page.tsx              # Event listing
│   │   ├── [eventId]/page.tsx    # Event details
│   │   ├── create/page.tsx       # Create event form
│   │   └── [eventId]/edit/page.tsx
│   ├── my-events/page.tsx        # User's created events
│   ├── my-registrations/page.tsx # User's registrations
│   ├── admin/
│   │   ├── users/page.tsx        # User management
│   │   └── users/[userId]/page.tsx # Role management
│   ├── auth/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   └── profile/
│       └── page.tsx              # Change password, account settings
│
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   └── AuthProvider.tsx
│   ├── events/
│   │   ├── EventCard.tsx
│   │   ├── EventGrid.tsx
│   │   ├── EventForm.tsx
│   │   └── RegistrationButton.tsx
│   ├── admin/
│   │   ├── UserTable.tsx
│   │   └── RoleManager.tsx
│   └── common/
│       ├── LoadingSpinner.tsx
│       ├── ErrorMessage.tsx
│       └── Pagination.tsx
│
├── lib/
│   ├── api.ts                    # API client with auth
│   ├── auth.ts                   # Cognito/Amplify auth utilities
│   └── utils.ts                  # Helper functions
│
├── hooks/
│   ├── useAuth.ts                # Authentication state
│   ├── useEvents.ts              # Event data fetching
│   └── useToast.ts               # Notifications
│
├── types/
│   └── index.ts                  # TypeScript interfaces
│
└── middleware.ts                 # Route protection
```

### Route Protection Matrix

| Route | Public | User | Organizer | Admin |
|-------|--------|------|-----------|-------|
| `/` | ✓ | ✓ | ✓ | ✓ |
| `/about`, `/contact` | ✓ | ✓ | ✓ | ✓ |
| `/auth/*` | ✓ | - | - | - |
| `/events` | - | ✓ | ✓ | ✓ |
| `/events/[id]` | - | ✓ | ✓ | ✓ |
| `/events/create` | - | - | ✓ | ✓ |
| `/events/[id]/edit` | - | - | Owner | ✓ |
| `/my-events` | - | - | ✓ | ✓ |
| `/my-registrations` | - | ✓ | ✓ | ✓ |
| `/admin/*` | - | - | - | ✓ |
| `/profile` | - | ✓ | ✓ | ✓ |

---

## 7. Lambda Function Structure

### Function Organization

```
backend/
├── src/
│   ├── handlers/
│   │   ├── events/
│   │   │   ├── list.ts           # GET /events
│   │   │   ├── get.ts            # GET /events/:id
│   │   │   ├── create.ts         # POST /events
│   │   │   ├── update.ts         # PUT /events/:id
│   │   │   ├── delete.ts         # DELETE /events/:id
│   │   │   └── myEvents.ts       # GET /events/my-events
│   │   ├── registrations/
│   │   │   ├── register.ts       # POST /events/:id/register
│   │   │   ├── cancel.ts         # DELETE /events/:id/register
│   │   │   ├── list.ts           # GET /registrations
│   │   │   └── eventRegs.ts      # GET /events/:id/registrations
│   │   ├── admin/
│   │   │   ├── listUsers.ts      # GET /admin/users
│   │   │   ├── getUser.ts        # GET /admin/users/:id
│   │   │   ├── addRole.ts        # POST /admin/users/:id/roles
│   │   │   └── removeRole.ts     # DELETE /admin/users/:id/roles/:role
│   │   └── triggers/
│   │       ├── postConfirmation.ts   # Cognito trigger
│   │       └── preTokenGeneration.ts # Add roles to JWT
│   │
│   ├── services/
│   │   ├── eventService.ts       # Event business logic
│   │   ├── registrationService.ts
│   │   └── userService.ts
│   │
│   ├── repositories/
│   │   ├── eventRepository.ts    # DynamoDB event operations
│   │   ├── registrationRepository.ts
│   │   └── userRepository.ts
│   │
│   ├── middleware/
│   │   ├── auth.ts               # JWT validation helper
│   │   ├── validator.ts          # Request validation
│   │   └── errorHandler.ts       # Error response formatting
│   │
│   ├── utils/
│   │   ├── dynamodb.ts           # DynamoDB client
│   │   ├── cognito.ts            # Cognito admin client
│   │   └── response.ts           # API response helpers
│   │
│   └── types/
│       └── index.ts              # TypeScript interfaces
│
├── infrastructure/
│   └── cdk/                      # AWS CDK stack definitions
│       ├── lib/
│       │   ├── api-stack.ts
│       │   ├── auth-stack.ts
│       │   ├── database-stack.ts
│       │   └── frontend-stack.ts
│       └── bin/app.ts
│
└── tests/
    ├── unit/
    └── integration/
```

---

## 8. Infrastructure as Code (AWS CDK)

### Stack Organization

```typescript
// Main App
const app = new cdk.App();

// Shared resources
const authStack = new AuthStack(app, 'EventSystem-Auth');
const databaseStack = new DatabaseStack(app, 'EventSystem-Database');

// API with dependencies
const apiStack = new ApiStack(app, 'EventSystem-API', {
  userPool: authStack.userPool,
  table: databaseStack.table,
});

// Frontend
const frontendStack = new FrontendStack(app, 'EventSystem-Frontend', {
  apiEndpoint: apiStack.apiEndpoint,
  userPoolId: authStack.userPool.userPoolId,
  userPoolClientId: authStack.userPoolClient.userPoolClientId,
});
```

### Key CDK Constructs

- **Cognito User Pool**: User authentication with groups
- **DynamoDB Table**: Single table with GSIs, on-demand capacity
- **API Gateway**: REST API with Cognito authorizer
- **Lambda Functions**: Node.js 20.x, bundled with esbuild
- **WAF WebACL**: Rate limiting, SQL injection protection
- **Amplify App**: Next.js deployment from Git

---

## 9. Security Considerations

### AWS WAF Rules

1. **Rate Limiting**: 1000 requests per 5 minutes per IP
2. **SQL Injection**: AWS managed rule set
3. **XSS Protection**: AWS managed rule set
4. **Known Bad Inputs**: AWS managed rule set
5. **Geographic Restrictions**: Optional by region

### Data Protection

- All data encrypted at rest (DynamoDB, S3)
- All traffic encrypted in transit (HTTPS only)
- Cognito handles password hashing (SRP protocol)
- API Gateway validates all JWT tokens
- Lambda IAM roles follow least-privilege principle

### Input Validation

- All API inputs validated with Zod schemas
- Event dates must be in the future (for creation)
- MaxAttendees must be non-negative integer
- Email format validation on registration

---

## 10. Migration Strategy

### Phase 1: Infrastructure Setup
1. Deploy AWS CDK stacks (Auth, Database, API Gateway)
2. Configure Cognito User Pool with groups
3. Create DynamoDB table with GSIs
4. Set up WAF rules

### Phase 2: Backend Development
1. Implement Lambda handlers for all endpoints
2. Create Cognito triggers for role assignment
3. Write integration tests
4. Deploy to staging environment

### Phase 3: Frontend Development
1. Set up Next.js project with Amplify
2. Implement authentication flows
3. Build all page components
4. Integrate with API endpoints

### Phase 4: Data Migration
1. Export existing SQLite data
2. Transform data to DynamoDB format
3. Migrate users to Cognito
4. Import events and registrations

### Phase 5: Testing & Cutover
1. End-to-end testing
2. Performance testing
3. Security audit
4. DNS cutover
5. Monitor and validate

---

## 11. Monitoring & Observability

### CloudWatch Metrics

- API Gateway: Latency, 4xx/5xx errors, request count
- Lambda: Duration, errors, throttles, concurrent executions
- DynamoDB: Read/write capacity, throttled requests
- Cognito: Sign-up/sign-in success rates

### Logging

- Structured JSON logging in all Lambda functions
- Log levels: ERROR, WARN, INFO, DEBUG
- Request correlation IDs for tracing
- CloudWatch Log Insights queries for analysis

### Alarms

- API error rate > 1% for 5 minutes
- Lambda error rate > 0.1%
- DynamoDB throttled requests > 0
- Cognito authentication failures spike

---

## 12. Cost Estimation

### Expected Monthly Costs (Low Traffic)

| Service | Usage Estimate | Cost |
|---------|---------------|------|
| Lambda | 100K invocations | ~$0.20 |
| API Gateway | 100K requests | ~$0.35 |
| DynamoDB | On-demand, 1GB | ~$1.25 |
| Cognito | 1K MAU | Free tier |
| Amplify | Build + hosting | ~$5.00 |
| WAF | 1M requests | ~$6.00 |
| **Total** | | **~$13/month** |

### Scaling Considerations

- DynamoDB on-demand scales automatically
- Lambda concurrent execution limit: 1000 (default)
- API Gateway: 10,000 requests/second (default)
- Consider provisioned capacity for predictable high load

---

## Appendix A: BDD Requirements Mapping

See `BDD_REQUIREMENTS.md` for complete Gherkin scenarios. All requirements are implemented in the new architecture:

| Feature | API Endpoints | Frontend Pages |
|---------|--------------|----------------|
| User Registration | POST /auth/signup | /auth/register |
| User Authentication | POST /auth/signin, /signout | /auth/login |
| Event Browsing | GET /events, /events/:id | /events, /events/[id] |
| Event Registration | POST/DELETE /events/:id/register | /events/[id] |
| Event Management | CRUD /events | /events/create, edit |
| User Administration | /admin/users/* | /admin/users/* |
| Role Management | /admin/users/:id/roles | /admin/users/[id] |
| Password Management | /auth/change-password | /profile |

---

## Appendix B: Environment Variables

### Backend (Lambda)

```
DYNAMODB_TABLE_NAME=EventSystem
COGNITO_USER_POOL_ID=us-east-1_xxxxx
COGNITO_CLIENT_ID=xxxxxxxxx
AWS_REGION=us-east-1
```

### Frontend (Next.js)

```
NEXT_PUBLIC_API_URL=https://api.example.com/v1
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_xxxxx
NEXT_PUBLIC_COGNITO_CLIENT_ID=xxxxxxxxx
NEXT_PUBLIC_COGNITO_REGION=us-east-1
```
