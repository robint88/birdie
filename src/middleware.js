import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Everything under /dashboard and the watches CRUD API requires a signed-in
// user. The cron route is intentionally NOT matched here — it is protected by a
// shared secret header instead (see src/app/api/cron/check-watches/route.js),
// because Vercel Cron calls it without a Clerk session.
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/watches(.*)",
  // Place autocomplete proxies our Duffel token — keep it signed-in only.
  "/api/places(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|png|gif|svg|ico|woff2?|ttf)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
