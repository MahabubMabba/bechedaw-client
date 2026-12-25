import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// In the browser, omit baseURL so Better Auth sends same-origin requests to /api/auth
// on whichever domain the app is served from (localhost, Vercel preview, or production).
export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || undefined,
  plugins: [jwtClient()],
});
