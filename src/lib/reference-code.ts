import { randomInt } from "node:crypto";

// Characters chosen to avoid visual ambiguity (no 0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const PREFIX = "REG";

/**
 * Generate a human-friendly reference code, e.g. "REG-7G4K2P9Q".
 * Uses a CSPRNG so codes are not guessable in sequence.
 */
export function generateReferenceCode(): string {
  let body = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    body += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `${PREFIX}-${body}`;
}

const REFERENCE_CODE_RE = new RegExp(`^${PREFIX}-[${ALPHABET}]{${CODE_LENGTH}}$`);

/** True when `value` matches the reference-code format produced above. */
export function isValidReferenceCode(value: string): boolean {
  return REFERENCE_CODE_RE.test(value);
}

/** Normalise user input (trim + uppercase) before lookup. */
export function normalizeReferenceCode(value: string): string {
  return value.trim().toUpperCase();
}
