import crypto from "crypto";

const KIOSK_SHARED_SECRET =
  process.env.KIOSK_HMAC_SECRET || "codesoch-kiosk-hmac-v1-sudhir-tutorials-2026";
const MAX_SKEW_MS = 5 * 60 * 1000; // 5-minute rolling replay window

export function verifyKioskHeaders(headers: {
  get: (name: string) => string | null;
}): boolean {
  const tsRaw = headers.get("x-codesoch-kiosk-ts");
  const sig = headers.get("x-codesoch-kiosk-sig");

  if (tsRaw && sig) {
    const ts = Number(tsRaw);
    if (!Number.isFinite(ts)) return false;
    if (Math.abs(Date.now() - ts) > MAX_SKEW_MS) return false;

    const expected = crypto
      .createHmac("sha256", KIOSK_SHARED_SECRET)
      .update(`${tsRaw}:codesoch-kiosk-v1`)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  // Optional dev-only legacy fallback (disabled by default in strict mode)
  if (
    process.env.ALLOW_LEGACY_KIOSK_HEADER === "true" &&
    headers.get("x-codesoch-kiosk") === "1"
  ) {
    return true;
  }

  return false;
}
