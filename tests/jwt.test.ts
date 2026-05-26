import { describe, it, expect } from "vitest";
import { signToken, verifyToken, type AdminSession } from "@/lib/jwt";

describe("session JWTs", () => {
  it("signs and verifies a payload round-trip", async () => {
    const token = await signToken({ role: "admin", username: "admin" });
    const payload = await verifyToken<AdminSession>(token);
    expect(payload?.role).toBe("admin");
    expect(payload?.username).toBe("admin");
  });

  it("returns null for a tampered token", async () => {
    const token = await signToken({ role: "admin", username: "admin" });
    const tampered = token.slice(0, -3) + (token.endsWith("x") ? "yyy" : "xxx");
    expect(await verifyToken(tampered)).toBeNull();
  });

  it("returns null for garbage or missing tokens", async () => {
    expect(await verifyToken("not.a.jwt")).toBeNull();
    expect(await verifyToken(undefined)).toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signToken({ role: "admin", username: "admin" });
    const original = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "a-completely-different-secret-value-here";
    try {
      expect(await verifyToken(token)).toBeNull();
    } finally {
      process.env.SESSION_SECRET = original;
    }
  });
});
