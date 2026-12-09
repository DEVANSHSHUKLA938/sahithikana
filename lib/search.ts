export function buildSafeRegex(input: string): RegExp {
  const cleaned = (input || "").trim();
  const escaped = cleaned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(escaped, "i");
}
