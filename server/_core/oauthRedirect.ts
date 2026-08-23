/**
 * Keeps OAuth returns inside this app. Relative paths are allowed; protocol-relative
 * paths and backslashes are rejected to avoid open redirects after authentication.
 */
export function safeReturnTo(returnTo?: string): string {
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//") || returnTo.includes("\\")) {
    return "/";
  }
  return returnTo;
}
