import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/subjects(.*)',
  '/assignments(.*)',
  '/exams(.*)',
  '/api/ai(.*)',
  '/api/assignments(.*)',
  '/api/subjects(.*)',
]);

const isAuthRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
]);

const CLERK_COOKIE_NAMES = [
  "__session",
  "__client_uat",
  "__clerk_db_jwt",
  "__clerk_handshake",
];

const decodeJwtPayload = (value: string) => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (base64.length % 4)) % 4;
  const padded = `${base64}${"=".repeat(padding)}`;
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

const isSessionJwtExpired = (jwt: string) => {
  const parts = jwt.split(".");
  if (parts.length !== 3) return false;

  try {
    const payload = JSON.parse(decodeJwtPayload(parts[1])) as {
      exp?: number;
    };

    if (typeof payload.exp !== "number") {
      return false;
    }

    return payload.exp * 1000 < Date.now();
  } catch {
    return false;
  }
};

const clearClerkCookies = (response: NextResponse) => {
  for (const name of CLERK_COOKIE_NAMES) {
    response.cookies.set({
      name,
      value: "",
      path: "/",
      expires: new Date(0),
    });
  }
};

export default clerkMiddleware(async (auth, req) => {
  if (isAuthRoute(req)) {
    const response = NextResponse.next();
    const sessionToken = req.cookies.get("__session")?.value;

    // If a clearly expired session cookie is present on auth routes, clear it to avoid refresh loops.
    if (sessionToken && isSessionJwtExpired(sessionToken)) {
      clearClerkCookies(response);
    }

    return response;
  }

  if (isProtectedRoute(req)) {
     await auth.protect();
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
