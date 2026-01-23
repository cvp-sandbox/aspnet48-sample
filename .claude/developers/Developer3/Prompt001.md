# Developer 3 - Task 3.1: Next.js Project Setup

## Branch Name
`feature/nextjs-setup`

## Prerequisites
**IMPORTANT**: This task depends on Developer 1 completing Task 1.1 (project setup).
Wait for the `feature/project-setup` branch to be merged into `ai-working` before starting.

## Context
We are building the frontend for an Event Registration System using Next.js 14 with React 18. The frontend will be hosted on AWS Amplify and communicate with Lambda functions through API Gateway. Authentication is handled by Amazon Cognito.

See `docs/ARCHITECTURE.md` for the full architecture documentation.
See `BDD_REQUIREMENTS.md` for the functional requirements in Gherkin format.

## Your Task
Set up the Next.js 14 project with:
- App Router configuration
- TypeScript setup
- Tailwind CSS and shadcn/ui
- AWS Amplify integration
- Environment variables structure
- Basic layout and error handling

## Instructions

### 1. Create the branch
```bash
git checkout ai-working
git pull origin ai-working
git checkout -b feature/nextjs-setup
```

### 2. Initialize Next.js in the frontend directory
The `frontend/package.json` should already exist from Task 1.1. Update it to ensure all dependencies are present:

Update `frontend/package.json`:
```json
{
  "name": "@event-system/frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "aws-amplify": "^6.0.0",
    "@aws-amplify/ui-react": "^6.0.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "lucide-react": "^0.330.0",
    "tailwind-merge": "^2.2.0",
    "tailwindcss-animate": "^1.0.7",
    "react-hook-form": "^7.50.0",
    "@hookform/resolvers": "^3.3.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^14.2.0",
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "autoprefixer": "^10.4.0",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.4.0"
  }
}
```

### 3. Create Next.js configuration
Create `frontend/next.config.js`:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  eslint: {
    dirs: ['app', 'components', 'hooks', 'lib', 'types'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

module.exports = nextConfig;
```

### 4. Create Tailwind CSS configuration
Create `frontend/tailwind.config.ts`:
```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
```

Create `frontend/postcss.config.js`:
```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### 5. Create global styles
Create `frontend/app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 217.2 91.2% 59.8%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 224.3 76.3% 48%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

### 6. Create TypeScript types
Create `frontend/types/index.ts`:
```typescript
// User types
export type UserRole = 'Admin' | 'Organizer' | 'User';

export interface User {
  userId: string;
  email: string;
  username: string;
  roles: UserRole[];
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Event types
export interface Event {
  eventId: string;
  name: string;
  description: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
  createdBy: string;
  createdAt: string;
  registrationCount: number;
}

export interface CreateEventInput {
  name: string;
  description: string;
  eventDate: string;
  location: string;
  maxAttendees: number;
}

export interface UpdateEventInput {
  name?: string;
  description?: string;
  eventDate?: string;
  location?: string;
  maxAttendees?: number;
}

// Registration types
export interface Registration {
  eventId: string;
  userId: string;
  userEmail?: string;
  registrationDate: string;
  event?: Event;
}

// API types
export interface ApiError {
  error: string;
  message?: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextToken?: string;
  count: number;
}
```

### 7. Create utility functions
Create `frontend/lib/utils.ts`:
```typescript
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
```

### 8. Create Amplify configuration
Create `frontend/lib/amplify.ts`:
```typescript
import { Amplify } from 'aws-amplify';

export function configureAmplify() {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || '',
        userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '',
        loginWith: {
          email: true,
          oauth: {
            domain: process.env.NEXT_PUBLIC_COGNITO_DOMAIN || '',
            scopes: ['email', 'profile', 'openid'],
            redirectSignIn: [process.env.NEXT_PUBLIC_REDIRECT_SIGN_IN || 'http://localhost:3000'],
            redirectSignOut: [process.env.NEXT_PUBLIC_REDIRECT_SIGN_OUT || 'http://localhost:3000'],
            responseType: 'code',
          },
        },
      },
    },
  });
}

export const amplifyConfig = {
  userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID,
  userPoolClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID,
  region: process.env.NEXT_PUBLIC_COGNITO_REGION || 'us-east-1',
};
```

### 9. Create API client
Create `frontend/lib/api.ts`:
```typescript
import { fetchAuthSession } from 'aws-amplify/auth';

import { ApiError, PaginatedResponse, Event, Registration, User } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.accessToken?.toString();
    if (token) {
      return {
        Authorization: `Bearer ${token}`,
      };
    }
  } catch {
    // Not authenticated
  }
  return {};
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error: ApiError = await response.json().catch(() => ({
      error: `HTTP ${response.status}: ${response.statusText}`,
    }));
    throw new Error(error.error || 'An error occurred');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Event API
export const eventsApi = {
  list: (params?: { limit?: number; nextToken?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.nextToken) query.set('nextToken', params.nextToken);
    const queryString = query.toString();
    return request<PaginatedResponse<Event>>(`/events${queryString ? `?${queryString}` : ''}`);
  },

  get: (eventId: string) => request<Event>(`/events/${eventId}`),

  create: (data: {
    name: string;
    description: string;
    eventDate: string;
    location: string;
    maxAttendees: number;
  }) =>
    request<Event>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (eventId: string, data: Partial<Event>) =>
    request<Event>(`/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (eventId: string) =>
    request<void>(`/events/${eventId}`, {
      method: 'DELETE',
    }),

  myEvents: () => request<PaginatedResponse<Event>>('/events/my-events'),
};

// Registration API
export const registrationsApi = {
  register: (eventId: string) =>
    request<{ message: string; registration: Registration }>(`/events/${eventId}/register`, {
      method: 'POST',
    }),

  cancel: (eventId: string) =>
    request<void>(`/events/${eventId}/register`, {
      method: 'DELETE',
    }),

  myRegistrations: () => request<PaginatedResponse<Registration>>('/registrations'),

  eventRegistrations: (eventId: string) =>
    request<PaginatedResponse<Registration>>(`/events/${eventId}/registrations`),
};

// Admin API
export const adminApi = {
  listUsers: (params?: { limit?: number; nextToken?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.nextToken) query.set('nextToken', params.nextToken);
    const queryString = query.toString();
    return request<PaginatedResponse<User>>(`/admin/users${queryString ? `?${queryString}` : ''}`);
  },

  getUser: (userId: string) => request<User & { roles: string[] }>(`/admin/users/${userId}`),

  addRole: (userId: string, role: string) =>
    request<{ message: string }>(`/admin/users/${userId}/roles`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  removeRole: (userId: string, role: string) =>
    request<void>(`/admin/users/${userId}/roles/${role}`, {
      method: 'DELETE',
    }),
};
```

### 10. Create root layout
Create `frontend/app/layout.tsx`:
```typescript
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import './globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Event Registration System',
  description: 'Register and manage events',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

### 11. Create providers wrapper
Create `frontend/components/providers.tsx`:
```typescript
'use client';

import { useEffect, useState } from 'react';

import { configureAmplify } from '@/lib/amplify';

export function Providers({ children }: { children: React.ReactNode }) {
  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    configureAmplify();
    setIsConfigured(true);
  }, []);

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return <>{children}</>;
}
```

### 12. Create placeholder home page
Create `frontend/app/page.tsx`:
```typescript
export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Event Registration System</h1>
        <p className="text-muted-foreground text-lg mb-8">
          Discover and register for upcoming events
        </p>
        <div className="flex gap-4 justify-center">
          <a
            href="/auth/login"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
          >
            Sign In
          </a>
          <a
            href="/auth/register"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            Register
          </a>
        </div>
      </div>
    </main>
  );
}
```

### 13. Create error handling
Create `frontend/app/error.tsx`:
```typescript
'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
        <p className="text-muted-foreground mb-8">{error.message}</p>
        <button
          onClick={reset}
          className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
```

Create `frontend/app/not-found.tsx`:
```typescript
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Page Not Found</h2>
        <p className="text-muted-foreground mb-8">
          The page you are looking for does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
```

Create `frontend/app/loading.tsx`:
```typescript
export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}
```

### 14. Create environment file template
Create `frontend/.env.example`:
```
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001/v1

# Cognito Configuration
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
NEXT_PUBLIC_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_COGNITO_REGION=us-east-1
NEXT_PUBLIC_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com

# OAuth Redirects
NEXT_PUBLIC_REDIRECT_SIGN_IN=http://localhost:3000
NEXT_PUBLIC_REDIRECT_SIGN_OUT=http://localhost:3000
```

### 15. Create next-env.d.ts
Create `frontend/next-env.d.ts`:
```typescript
/// <reference types="next" />
/// <reference types="next/image-types/global" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/basic-features/typescript for more information.
```

## Success Criteria
- [ ] `frontend/package.json` with all dependencies
- [ ] `frontend/next.config.js` configured
- [ ] `frontend/tailwind.config.ts` with shadcn/ui compatible theme
- [ ] `frontend/postcss.config.js` configured
- [ ] `frontend/app/globals.css` with Tailwind and CSS variables
- [ ] `frontend/types/index.ts` with all TypeScript types
- [ ] `frontend/lib/utils.ts` with utility functions
- [ ] `frontend/lib/amplify.ts` with Cognito configuration
- [ ] `frontend/lib/api.ts` with API client
- [ ] `frontend/app/layout.tsx` root layout
- [ ] `frontend/components/providers.tsx` context providers
- [ ] `frontend/app/page.tsx` home page placeholder
- [ ] `frontend/app/error.tsx`, `not-found.tsx`, `loading.tsx`
- [ ] `frontend/.env.example` environment template
- [ ] `npm run dev` starts development server without errors
- [ ] `npm run build` builds successfully
- [ ] `npm run lint` passes

## When Complete
1. Commit all changes with message: "feat: initialize Next.js 14 project with Tailwind and Amplify"
2. Push to origin: `git push -u origin feature/nextjs-setup`
3. Create a Pull Request to merge into `ai-working` branch
4. Report back: "ARCHITECT TASK COMPLETED: Pull Request #XX"

## Questions?
If you have questions or encounter blockers, prefix your message with:
`ARCHITECT REQUEST: <your question>`
