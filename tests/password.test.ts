import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("password hashing", () => {
  it("stores a bcrypt hash, never the plaintext", async () => {
    const hash = await hashPassword("supersecret1");
    expect(hash).not.toBe("supersecret1");
    expect(hash).toMatch(/^\$2[aby]\$/); // bcrypt prefix
  });

  it("verifies the correct password and rejects the wrong one", async () => {
    const hash = await hashPassword("supersecret1");
    await expect(verifyPassword("supersecret1", hash)).resolves.toBe(true);
    await expect(verifyPassword("supersecret2", hash)).resolves.toBe(false);
  });

  it("salts: the same password hashes to different values", async () => {
    const a = await hashPassword("repeated-password");
    const b = await hashPassword("repeated-password");
    expect(a).not.toBe(b);
    await expect(verifyPassword("repeated-password", a)).resolves.toBe(true);
    await expect(verifyPassword("repeated-password", b)).resolves.toBe(true);
  });
});
