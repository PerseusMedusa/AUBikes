export function formatCents(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

export function daysBetween(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export function statusTone(status: string) {
  switch (status) {
    case "accepted":
      return "blue";
    case "paid":
    case "completed":
      return "teal";
    case "declined":
    case "cancelled":
      return "red";
    default:
      return "amber";
  }
}
