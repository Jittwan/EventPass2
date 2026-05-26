import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { SESSION_MAX_AGE } from "./constants";

// Pure JWT helpers (jose only) — safe to import from edge middleware.
// No `next/headers` import here; cookie wiring lives in auth.ts.

const ISSUER = "exam-register-system";

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET is missing or too short. Set it in your .env (min 16 chars).",
    );
  }
  return new TextEncoder().encode(secret);
}

export type AdminSession = JWTPayload & { role: "admin"; username: string };
export type SubmissionSession = JWTPayload & {
  registrationId: string;
  referenceCode: string;
};

export async function signToken(payload: JWTPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

/** Verify a raw JWT string. Returns null on any failure. */
export async function verifyToken<T extends JWTPayload>(
  token: string | undefined,
): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: ISSUER });
    return payload as T;
  } catch {
    return null;
  }
}
