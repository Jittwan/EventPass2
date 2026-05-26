import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { ADMIN_COOKIE, SUBMISSION_COOKIE, SESSION_MAX_AGE } from "./constants";
import { ApiError } from "./api-response";
import {
  signToken,
  verifyToken,
  type AdminSession,
  type SubmissionSession,
} from "./jwt";

export type { AdminSession, SubmissionSession } from "./jwt";

// --- cookie helpers (route handlers / server components) -------------------

const baseCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};

export async function createAdminSession(username: string): Promise<void> {
  const token = await signToken({ role: "admin", username });
  (await cookies()).set(ADMIN_COOKIE, token, baseCookieOptions);
}

export async function createSubmissionSession(
  registrationId: string,
  referenceCode: string,
): Promise<void> {
  const token = await signToken({ registrationId, referenceCode });
  (await cookies()).set(SUBMISSION_COOKIE, token, baseCookieOptions);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const payload = await verifyToken<AdminSession>(token);
  return payload?.role === "admin" ? payload : null;
}

export async function getSubmissionSession(): Promise<SubmissionSession | null> {
  const token = (await cookies()).get(SUBMISSION_COOKIE)?.value;
  return verifyToken<SubmissionSession>(token);
}

export async function clearAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function clearSubmissionSession(): Promise<void> {
  (await cookies()).delete(SUBMISSION_COOKIE);
}

// --- route guards ----------------------------------------------------------

/** Return the admin session or throw 401 — use at the top of admin routes. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) throw new ApiError(401, "Admin authentication required");
  return session;
}

/** Return the submission session or throw 401 — use in submission routes. */
export async function requireSubmission(): Promise<SubmissionSession> {
  const session = await getSubmissionSession();
  if (!session) throw new ApiError(401, "Please sign in with your reference code");
  return session;
}

// --- admin credential check ------------------------------------------------

/** Constant-time string comparison that tolerates differing lengths. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    timingSafeEqual(bufA, bufA); // keep timing roughly constant
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/** Validate admin login against ADMIN_USERNAME / ADMIN_PASSWORD from .env. */
export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass) {
    throw new Error("ADMIN_USERNAME / ADMIN_PASSWORD are not configured.");
  }
  // Evaluate both so the result does not short-circuit on username alone.
  const userOk = safeEqual(username, expectedUser);
  const passOk = safeEqual(password, expectedPass);
  return userOk && passOk;
}
