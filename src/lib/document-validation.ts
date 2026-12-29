export function detectMime(bytes: Uint8Array, declared: string): string | null {
  const starts = (signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return declared === "application/pdf" ? declared : null;
  if (starts([0xff, 0xd8, 0xff])) return declared === "image/jpeg" ? declared : null;
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return declared === "image/png" ? declared : null;
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return declared === "image/webp" ? declared : null;
  return null;
}
