// Only known, non-sensitive Auth messages may reach the server log. Never log
// the raw error: it could contain request headers, credentials or session data.
const safeMessages = new Set([
  "Invalid API key",
  "Invalid login credentials",
  "Email not confirmed",
  "Database error querying schema",
]);

const safeCodes = new Set([
  "invalid_credentials",
  "email_not_confirmed",
  "user_banned",
  "over_request_rate_limit",
  "over_email_send_rate_limit",
  "unexpected_failure",
  "request_timeout",
  "email_provider_disabled",
  "provider_disabled",
  "bad_jwt",
]);

export function getLoginFailure(error: unknown) {
  const details = error && typeof error === "object"
    ? error as Record<string, unknown>
    : {};
  const code = typeof details.code === "string" ? details.code : "";
  const upstreamStatus = typeof details.status === "number" &&
    Number.isInteger(details.status) && details.status >= 100 && details.status <= 599
    ? details.status : null;

  let status = 503;
  let message = "Sign-in is temporarily unavailable.";

  if (code === "invalid_credentials" || code === "user_banned") {
    status = 401;
    message = "Invalid email address or password.";
  } else if (code === "email_not_confirmed") {
    status = 403;
    message = "Confirm your email address before signing in.";
  } else if (upstreamStatus === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit") {
    status = 429;
    message = "Too many sign-in attempts. Wait a moment and try again.";
  }

  return {
    status,
    message,
    diagnostic: {
      code: safeCodes.has(code) ? code : "unknown",
      status: upstreamStatus,
      message: typeof details.message === "string" && safeMessages.has(details.message)
        ? details.message : "Auth error details withheld",
    },
  };
}
