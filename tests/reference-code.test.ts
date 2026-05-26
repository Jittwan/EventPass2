import { describe, it, expect } from "vitest";
import {
  generateReferenceCode,
  isValidReferenceCode,
  normalizeReferenceCode,
} from "@/lib/reference-code";

describe("reference codes", () => {
  it("matches the REG-XXXXXXXX format", () => {
    expect(generateReferenceCode()).toMatch(/^REG-[A-Z2-9]{8}$/);
  });

  it("never uses visually ambiguous characters (0/O/1/I/L)", () => {
    for (let i = 0; i < 500; i++) {
      const body = generateReferenceCode().slice(4);
      expect(body).not.toMatch(/[01OIL]/);
    }
  });

  it("is effectively unique across many generations", () => {
    const codes = new Set<string>();
    for (let i = 0; i < 5000; i++) codes.add(generateReferenceCode());
    // 31^8 keyspace — 5000 draws should not collide in practice.
    expect(codes.size).toBe(5000);
  });

  it("validates only correctly-formatted codes", () => {
    expect(isValidReferenceCode(generateReferenceCode())).toBe(true);
    expect(isValidReferenceCode("REG-7G4K2P9Q")).toBe(true);
    expect(isValidReferenceCode("REG-1234567O")).toBe(false); // ambiguous chars
    expect(isValidReferenceCode("reg-abcdefgh")).toBe(false); // lowercase
    expect(isValidReferenceCode("REG-SHORT")).toBe(false);
    expect(isValidReferenceCode("")).toBe(false);
  });

  it("normalizes user input (trim + uppercase)", () => {
    expect(normalizeReferenceCode("  reg-7g4k2p9q  ")).toBe("REG-7G4K2P9Q");
  });
});
