export interface SessionLike {
  role?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface ListingCandidateLike {
  _id?: string | { toString(): string } | null;
  id?: string | null;
  title?: string | null;
  kitchenName?: string | null;
  city?: string | null;
}

export function isAdminUser(session?: SessionLike | null): boolean {
  if (!session || typeof session.role !== "string") return false;
  return session.role.trim().toLowerCase() === "admin";
}

export function normalizeKey(value?: string | null): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\u00A0/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getRecordId(item: ListingCandidateLike): string {
  if (typeof item.id === "string" && item.id.trim()) {
    return item.id.trim();
  }
  if (item._id !== undefined && item._id !== null) {
    return typeof item._id === "string" ? item._id.trim() : item._id.toString().trim();
  }
  return "";
}

export function isDuplicateListing(
  existing: ListingCandidateLike[],
  candidateTitle: string,
  candidateCity: string,
  excludeId?: string
): boolean {
  const normTitle = normalizeKey(candidateTitle);
  const normCity = normalizeKey(candidateCity);
  if (!normTitle || !normCity || !Array.isArray(existing)) return false;

  const normalizedExcludeId = (excludeId || "").trim();

  return existing.some((item) => {
    if (!item) return false;
    const itemId = getRecordId(item);
    if (normalizedExcludeId && itemId && itemId === normalizedExcludeId) {
      return false;
    }

    const itemName = normalizeKey(item.title || item.kitchenName);
    const itemCity = normalizeKey(item.city);
    return Boolean(itemName && itemCity && itemName === normTitle && itemCity === normCity);
  });
}

export function getEmptyStateMessage(
  entity: "room" | "tiffin",
  cityFilter?: string
): string {
  const cleanCity = typeof cityFilter === "string" ? cityFilter.replace(/\s+/g, " ").trim() : "";
  const label = entity === "room" ? "verified rooms" : "home-tiffin kitchens";

  if (cleanCity) {
    return `No ${label} found for "${cleanCity}" yet. Try clearing the city filter or list one for ${cleanCity}.`;
  }

  return `No ${label} listed yet. Click the list button above to add the first one.`;
}