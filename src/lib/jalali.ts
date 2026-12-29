import { toGregorian, toJalaali, isValidJalaaliDate } from "jalaali-js";
import { normalizeDigits } from "@/lib/transaction";
export function jalaliInputToIso(value: string): string | null {
  const normalized = normalizeDigits(value).replace(/-/g, "/");
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(normalized);
  if (!match) return null;
  const jy = Number(match[1]), jm = Number(match[2]), jd = Number(match[3]);
  if (!isValidJalaaliDate(jy, jm, jd)) return null;
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}
export function isoToJalali(value: string): string {
  const [gy, gm, gd] = value.split("-").map(Number);
  const result = toJalaali(gy, gm, gd);
  return `${result.jy}/${String(result.jm).padStart(2, "0")}/${String(result.jd).padStart(2, "0")}`;
}
