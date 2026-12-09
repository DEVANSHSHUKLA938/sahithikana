const UNITS: Record<string, number> = {
  zero: 0,
  shunya: 0,
  one: 1,
  ek: 1,
  two: 2,
  do: 2,
  three: 3,
  teen: 3,
  tin: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  six: 6,
  chhe: 6,
  chhah: 6,
  seven: 7,
  saat: 7,
  sat: 7,
  eight: 8,
  aath: 8,
  ath: 8,
  nine: 9,
  nau: 9,
  no: 9,
  ten: 10,
  das: 10,
  dus: 10,
  eleven: 11,
  gyarah: 11,
  twelve: 12,
  barah: 12,
  thirteen: 13,
  terah: 13,
  fourteen: 14,
  chaudah: 14,
  fifteen: 15,
  pandrah: 15,
  sixteen: 16,
  solah: 16,
  seventeen: 17,
  satrah: 17,
  eighteen: 18,
  atharah: 18,
  nineteen: 19,
  unnis: 19,
  twentyone: 21,
  ikkis: 21,
  twentytwo: 22,
  bais: 22,
  twentyfive: 25,
  pachis: 25,
  pachees: 25,
  thirtysix: 36,
  chhattis: 36,
  fortyfive: 45,
  paintalis: 45,
  fiftyfive: 55,
  pachpan: 55,
};

const TENS: Record<string, number> = {
  twenty: 20,
  bees: 20,
  thirty: 30,
  tees: 30,
  forty: 40,
  chalis: 40,
  chaalis: 40,
  fifty: 50,
  pachas: 50,
  pachaas: 50,
  sixty: 60,
  saath: 60,
  sath: 60,
  seventy: 70,
  sattar: 70,
  eighty: 80,
  assi: 80,
  ninety: 90,
  nabbe: 90,
};

const DIGIT_SCRIPT_MAPS: Array<[string, string]> = [
  ["०१२३४५६७८९", "0123456789"],
  ["০১২৩৪৫৬৭৮৯", "0123456789"],
  ["௦௧௨௩௪௫௬௭௮௯", "0123456789"],
  ["౦౧౨౩౪౫౬౭౮౯", "0123456789"],
  ["೦೧೨೩೪೫೬೭٨೯", "0123456789"],
];

function normalizeIndicDigits(input: string): string {
  let out = input;
  for (const [sourceDigits, asciiDigits] of DIGIT_SCRIPT_MAPS) {
    for (let i = 0; i < sourceDigits.length; i += 1) {
      out = out.split(sourceDigits[i]).join(asciiDigits[i]);
    }
  }
  return out;
}

export function parseSpokenNumber(transcript: string): number | null {
  if (!transcript || typeof transcript !== "string") return null;

  const normalized = normalizeIndicDigits(transcript.toLowerCase());

  const cleaned = normalized
    .replace(/[₹,]/g, " ")
    .replace(/\bsaade\s+dedh\b|\bsadhe\s+dedh\b/g, " 2 ")
    .replace(/\bsaade\s+dhai\b|\bsadhe\s+dhai\b/g, " 3 ")
    .replace(/\bdedh\b|\bderh\b/g, " 1.5 ")
    .replace(/\bdhai\b/g, " 2.5 ")
    .replace(/\bsaade\b|\bsadhe\b/g, " halfplus ")
    .replace(/\bk\b/g, " thousand ")
    .replace(/\bhazaar\b|\bhazar\b|\bhajaar\b|\bthousand\b/g, " thousand ")
    .replace(/\blakh\b|\blac\b|\blaakh\b/g, " lakh ")
    .replace(/\bhundred\b|\bsau\b|\bso\b/g, " hundred ");

  const tokens = cleaned.split(/[^a-z0-9.]+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let current = 0;
  let total = 0;
  let hit = false;
  let pendingHalfPlus = false;

  for (const tok of tokens) {
    if (tok === "halfplus") {
      pendingHalfPlus = true;
      hit = true;
      continue;
    }

    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      const numVal = Number(tok);
      if (Number.isFinite(numVal)) {
        const adjusted = pendingHalfPlus ? numVal + 0.5 : numVal;
        pendingHalfPlus = false;
        current += adjusted;
        hit = true;
      }
      continue;
    }

    if (tok in UNITS) {
      const unitVal = UNITS[tok];
      const adjusted = pendingHalfPlus ? unitVal + 0.5 : unitVal;
      pendingHalfPlus = false;
      current += adjusted;
      hit = true;
      continue;
    }

    if (tok in TENS) {
      const tensVal = TENS[tok];
      const adjusted = pendingHalfPlus ? tensVal + 0.5 : tensVal;
      pendingHalfPlus = false;
      current += adjusted;
      hit = true;
      continue;
    }

    if (tok === "hundred") {
      const base = current > 0 ? current : 1;
      const adjusted = pendingHalfPlus ? base + 0.5 : base;
      pendingHalfPlus = false;
      current = adjusted * 100;
      hit = true;
      continue;
    }

    if (tok === "thousand") {
      const base = current > 0 ? current : 1;
      const adjusted = pendingHalfPlus ? base + 0.5 : base;
      pendingHalfPlus = false;
      total += adjusted * 1000;
      current = 0;
      hit = true;
      continue;
    }

    if (tok === "lakh") {
      const base = current > 0 ? current : 1;
      const adjusted = pendingHalfPlus ? base + 0.5 : base;
      pendingHalfPlus = false;
      total += adjusted * 100000;
      current = 0;
      hit = true;
      continue;
    }
  }

  if (pendingHalfPlus && current > 0) {
    current += 0.5;
  }

  total += current;
  return hit && total > 0 ? Math.round(total) : null;
}