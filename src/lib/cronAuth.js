// Shared auth for cron routes. They're NOT behind Clerk (see src/middleware.js);
// instead they require a shared secret so only Vercel Cron (or you, manually)
// can trigger them. Vercel Cron automatically sends
// `Authorization: Bearer $CRON_SECRET`; for manual/local runs pass
// `x-cron-secret: <secret>`.
export function isCronAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed if unconfigured
  const auth = request.headers.get("authorization");
  const custom = request.headers.get("x-cron-secret");
  return auth === `Bearer ${secret}` || custom === secret;
}
