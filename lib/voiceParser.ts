const UNITS: Record<string, number> = {
  zero: 0, shunya: 0,
  one: 1, ek: 1,
  two: 2, do: 2,
  three: 3, teen: 3, tin: 3,
  four: 4, char: 4, chaar: 4,
  five: 5, paanch: 5, panch: 5,
  six: 6, chhe: 6, chhah: 6,
  seven: 7, saat: 7, sat: 7,
  eight: 8, aath: 8, ath: 8,
  nine: 9, nau: 9, no: 9,
  ten: 10, das: 10, dus: 10,
  eleven: 11, gyarah: 11,
  twelve: 12, barah: 12,
  thirteen: 13, terah: 13,
  fourteen: 14, chaudah: 14,
  fifteen: 15, pandrah: 15,
  sixteen: 16, solah: 16,
  seventeen: 17, satrah: 17,
  eighteen: 18, atharah: 18,
  nineteen: 19, unnis: 19,
};

const TENS: Record<string, number> = {
  twenty: 20, bees: 20,
  thirty: 30, tees: 30,
  forty: 40, chalis: 40,
  fifty: 50, pachas: 50,
  sixty: 60, saath: 60, sath: 60,
  seventy: 70, sattar: 70,
  eighty: 80, assi: 80,
  ninety: 90, nabbe: 90,
};

export function parseSpokenNumber(transcript: string): number | null {
  if (!transcript) return null;

  const cleaned = transcript
    .toLowerCase()
    .replace(/[₹,]/g, " ")
    .replace(/\bdedh\b/g, " 1.5 ")
    .replace(/\bdhai\b/g, " 2.5 ")
    .replace(/\bk\b/g, " thousand ")
    .replace(/\bhazaar\b|\bhazar\b|\bthousand\b/g, " thousand ")
    .replace(/\blakh\b|\blac\b/g, " lakh ")
    .replace(/\bhundred\b|\bsau\b|\bso\b/g, " hundred ");

  const directNums = cleaned.match(/\d+(?:\.\d+)?/g);
  if (directNums && directNums.length > 0) {
    let sum = 0;
    for (const n of directNums) {
      const val = Number(n);
      if (Number.isFinite(val)) sum += val;
    }
    if (cleaned.includes("lakh") && sum < 100) sum *= 100000;
    else if (cleaned.includes("thousand") && sum < 1000) sum *= 1000;
    return sum > 0 ? Math.round(sum) : null;
  }

  const tokens = cleaned.split(/[^a-z0-9]+/).filter(Boolean);
  let current = 0;
  let total = 0;
  let hit = false;

  for (const tok of tokens) {
    if (tok in UNITS) {
      current += UNITS[tok];
      hit = true;
    } else if (tok in TENS) {
      current += TENS[tok];
      hit = true;
    } else if (tok === "hundred") {
      current = (current || 1) * 100;
      hit = true;
    } else if (tok === "thousand") {
      total += (current || 1) * 1000;
      current = 0;
      hit = true;
    } else if (tok === "lakh") {
      total += (current || 1) * 100000;
      current = 0;
      hit = true;
    }
  }

  total += current;
  return hit && total > 0 ? Math.round(total) : null;
}
