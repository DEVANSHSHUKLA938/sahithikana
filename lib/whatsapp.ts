export function buildWhatsAppLink(phone: string | undefined, message: string) {
  const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
  const formattedPhone = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
  const encoded = encodeURIComponent(message);
  return formattedPhone
    ? "https://wa.me/" + formattedPhone + "?text=" + encoded
    : "https://wa.me/?text=" + encoded;
}

export function buildAgreementParentMessage(params: {
  fileName: string;
  safetyScore: number;
  monthlyRent?: string;
  securityDeposit?: string;
  redFlagCount: number;
  summary: string;
}) {
  return [
    "*SahiThikana AI Rent Agreement Report*",
    "File: " + params.fileName,
    "Safety Score: " + params.safetyScore + "/100",
    "Rent: " + (params.monthlyRent || "N/A") + " | Deposit: " + (params.securityDeposit || "N/A"),
    "Red Flags Detected: " + params.redFlagCount,
    "Summary: " + params.summary,
  ].join("\n");
}

export function buildPropertyParentMessage(params: {
  title: string;
  city: string;
  locality: string;
  rent: number;
  totalMonthlyEstimate: number;
  ownerPhone: string;
  liveVideoUrl: string;
}) {
  return [
    "*SahiThikana Verified Room Details*",
    "Room: " + params.title + " (" + params.locality + ", " + params.city + ")",
    "Base Rent: Rs " + params.rent + "/month",
    "Asli Kharcha (Est. Total): Rs " + params.totalMonthlyEstimate + "/month",
    "Owner Contact: " + params.ownerPhone,
    "Live Room Video: " + params.liveVideoUrl,
  ].join("\n");
}
