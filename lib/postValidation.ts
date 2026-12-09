export interface PropertyInput {
  title: string;
  city: string;
  rent: number;
  ownerName: string;
  phone?: string;
  videoUrl?: string;
}

export interface TiffinInput {
  kitchenName: string;
  city: string;
  monthlyPrice: number;
  providerName: string;
  phone?: string;
  videoUrl?: string;
}

export interface VaultProofInput {
  title: string;
  city: string;
  fileName: string;
  fileUrl: string;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function asNonEmptyString(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function asPositiveNumber(val: unknown): number {
  const num = typeof val === "number" ? val : Number(val);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : NaN;
}

export function validatePropertyPayload(
  raw: Record<string, unknown>
): ValidationResult<PropertyInput> {
  const title = asNonEmptyString(raw.title);
  const city = asNonEmptyString(raw.city);
  const ownerName = asNonEmptyString(raw.ownerName);
  const rent = asPositiveNumber(raw.rent);

  if (title.length < 3 || title.length > 140) {
    return { ok: false, error: "Title must be between 3 and 140 characters." };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }
  if (ownerName.length < 2 || ownerName.length > 100) {
    return { ok: false, error: "Owner name must be between 2 and 100 characters." };
  }
  if (Number.isNaN(rent) || rent > 5_000_000) {
    return { ok: false, error: "Monthly rent must be a valid positive number." };
  }

  return {
    ok: true,
    data: {
      title,
      city,
      rent,
      ownerName,
      phone: asNonEmptyString(raw.phone) || undefined,
      videoUrl: asNonEmptyString(raw.videoUrl) || undefined,
    },
  };
}

export function validateTiffinPayload(
  raw: Record<string, unknown>
): ValidationResult<TiffinInput> {
  const kitchenName = asNonEmptyString(raw.kitchenName);
  const city = asNonEmptyString(raw.city);
  const providerName = asNonEmptyString(raw.providerName);
  const monthlyPrice = asPositiveNumber(raw.monthlyPrice);

  if (kitchenName.length < 3 || kitchenName.length > 140) {
    return { ok: false, error: "Kitchen name must be between 3 and 140 characters." };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }
  if (providerName.length < 2 || providerName.length > 100) {
    return { ok: false, error: "Provider name must be between 2 and 100 characters." };
  }
  if (Number.isNaN(monthlyPrice) || monthlyPrice > 200_000) {
    return { ok: false, error: "Monthly price must be a valid positive number." };
  }

  return {
    ok: true,
    data: {
      kitchenName,
      city,
      monthlyPrice,
      providerName,
      phone: asNonEmptyString(raw.phone) || undefined,
      videoUrl: asNonEmptyString(raw.videoUrl) || undefined,
    },
  };
}

export function validateVaultProofPayload(
  raw: Record<string, unknown>
): ValidationResult<VaultProofInput> {
  const title = asNonEmptyString(raw.title);
  const city = asNonEmptyString(raw.city);
  const fileName = asNonEmptyString(raw.fileName);
  const fileUrl = asNonEmptyString(raw.fileUrl);

  if (title.length < 2 || title.length > 140) {
    return { ok: false, error: "Proof title must be between 2 and 140 characters." };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }
  if (!fileName || fileName.length > 200) {
    return { ok: false, error: "Valid file name is required." };
  }
  if (!fileUrl || (!fileUrl.startsWith("https://") && !fileUrl.startsWith("http://"))) {
    return { ok: false, error: "Valid proof file URL is required." };
  }

  return {
    ok: true,
    data: { title, city, fileName, fileUrl },
  };
}
