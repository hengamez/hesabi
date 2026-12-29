const small = ["صفر", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه", "ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const hundreds = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const scales = ["", "هزار", "میلیون", "میلیارد", "تریلیون", "کوادریلیون", "کوینتیلیون", "سکستیلیون"];

function threeDigitsToWords(value: number): string {
  if (value < 20) return small[value];
  const parts: string[] = [];
  const hundred = Math.floor(value / 100);
  const remainder = value % 100;
  if (hundred) parts.push(hundreds[hundred]);
  if (remainder < 20 && remainder > 0) parts.push(small[remainder]);
  else if (remainder >= 20) {
    parts.push(tens[Math.floor(remainder / 10)]);
    if (remainder % 10) parts.push(small[remainder % 10]);
  }
  return parts.join(" و ");
}

export function integerToPersianWords(value: bigint): string {
  if (value < 0n) return `منفی ${integerToPersianWords(-value)}`;
  if (value === 0n) return small[0];
  const groups: string[] = [];
  let remaining = value;
  let scaleIndex = 0;
  while (remaining > 0n) {
    if (scaleIndex >= scales.length) throw new RangeError("مبلغ برای تبدیل به حروف بیش از حد بزرگ است.");
    const group = Number(remaining % 1000n);
    if (group) groups.push(`${threeDigitsToWords(group)}${scales[scaleIndex] ? ` ${scales[scaleIndex]}` : ""}`);
    remaining /= 1000n;
    scaleIndex++;
  }
  return groups.reverse().join(" و ");
}

export function rialsToTomanWords(amountIrr: bigint): string {
  const toman = amountIrr / 10n;
  const remainderRial = amountIrr % 10n;
  const tomanPart = integerToPersianWords(toman);
  return remainderRial ? `${tomanPart} و ${integerToPersianWords(remainderRial)} ریال باقیمانده` : tomanPart;
}

export function tomansToRialWords(amountIrt: bigint): string {
  return integerToPersianWords(amountIrt * 10n);
}
