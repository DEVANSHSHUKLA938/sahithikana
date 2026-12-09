export interface SessionLike {
  role?: string | null;
  phone?: string | null;
  email?: string | null;
}

export function isAdminUser(session?: SessionLike | null): boolean {
  return (session?.role || "").toLowerCase() === "admin";
}

export function normalizeKey(value?: string | null): string {
  return (value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function isDuplicateListing(
  existing: Array<{ title?: string; kitchenName?: string; city?: string }>,
  candidateTitle: string,
  candidateCity: string
): boolean {
  const normTitle = normalizeKey(candidateTitle);
  const normCity = normalizeKey(candidateCity);
  if (!normTitle || !normCity) return false;

  return existing.some((item) => {
    const itemName = normalizeKey(item.title || item.kitchenName);
    const itemCity = normalizeKey(item.city);
    return itemName === normTitle && itemCity === normCity;
  });
}

export function getEmptyStateMessage(
  entity: "room" | "tiffin",
  cityFilter?: string
): string {
  const cleanCity = (cityFilter || "").trim();
  const label = entity === "room" ? "verified rooms" : "home-tiffin kitchens";
  if (cleanCity) {
    return `No ${label} found for "${cleanCity}" yet. Try clearing the city filter or list one.`;
  }
  return `No ${label} listed yet. Click the list button above to add the first one.`;
}
