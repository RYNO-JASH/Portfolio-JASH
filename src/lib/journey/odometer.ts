export type OdometerMode = "chapter" | "year";

export const ODOMETER_TRANSITION_MS = 520;
export const ODOMETER_FALLBACK_BUFFER_MS = 140;

/**
 * Formats a numeric value into fixed-width digit characters:
 * - "chapter": 2 digits ("01" .. "99")
 * - "year": 4 digits ("0000" .. "9999")
 */
export function formatOdometerDigits(value: number, mode: OdometerMode): number[] {
  const width = mode === "chapter" ? 2 : 4;
  const maxVal = mode === "chapter" ? 99 : 9999;
  const clamped = Math.max(0, Math.min(maxVal, Math.round(value)));
  const padded = String(clamped).padStart(width, "0");
  return padded.split("").map((ch) => Number.parseInt(ch, 10) || 0);
}

export function formatOdometerString(value: number, mode: OdometerMode): string {
  return formatOdometerDigits(value, mode).join("");
}
