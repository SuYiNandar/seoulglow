export const loginErrorMessages: Record<string, string> = {
  "confirmation-failed":
    "We could not confirm that link. Request a new email and try again.",
  "confirmation-link-invalid":
    "That confirmation link is invalid or has expired. Request a new one.",
  "missing-confirmation-code":
    "The confirmation link is missing its security code. Request a new email.",
  "authentication-unavailable":
    "Authentication is temporarily unavailable. Try again in a moment.",
};

export const loginInfoMessages: Record<string, string> = {
  "signed-out": "You have been signed out.",
  "password-updated": "Your password was updated. Sign in with the new password.",
  "email-confirmed": "Your email is confirmed. You can now sign in.",
};
