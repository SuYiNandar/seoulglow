export function formatSatang(satang: number): string {
  const amount = satang / 100;
  const fractionDigits = satang % 100 === 0 ? 0 : 2;
  return `฿${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function formatAdminPriceInput(satang: number): string {
  return (satang / 100).toFixed(satang % 100 === 0 ? 0 : 2);
}

export function formatAdminNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatAdminDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatAdminDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}
