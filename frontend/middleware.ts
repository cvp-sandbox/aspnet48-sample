import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that require authentication
const protectedRoutes = [
  '/events',
  '/my-events',
  '/my-registrations',
  '/profile',
];

// Routes that require admin role (checked client-side)
const adminRoutes = ['/admin'];

// Routes only for unauthenticated users
const authRoutes = ['/auth/login', '/auth/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check for auth cookie/token
  // Note: Full auth check happens client-side with Amplify
  // This is a basic redirect for better UX
  const hasAuthCookie = request.cookies.has('CognitoIdentityServiceProvider.clientId.LastAuthUser');

  // Redirect authenticated users away from auth pages
  if (authRoutes.some((route) => pathname.startsWith(route)) && hasAuthCookie) {
    return NextResponse.redirect(new URL('/events', request.url));
  }

  // Allow all other routes - detailed auth check happens client-side
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
