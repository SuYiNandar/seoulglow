export function readTrimmedString(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  if (!trimmed || trimmed.length > maxLength) return null;

  return trimmed;
}

export function readPassword(value: unknown) {
  if (typeof value !== "string") return null;
  if (!value || value.length > 72) return null;

  return value;
}

export function normalizeEmail(value: unknown) {
  const email = readTrimmedString(value, 254)?.toLowerCase() ?? null;

  if (!email || !isValidEmail(email)) return null;

  return email;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isStrongEnoughPassword(password: string) {
  return password.length >= 8;
}
