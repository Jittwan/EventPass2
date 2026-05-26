import { describe, it, expect } from "vitest";
import {
  registerSchema,
  updateRegistrationSchema,
  submissionLoginSchema,
  adminLoginSchema,
  registrationListQuerySchema,
} from "@/lib/validations";

const validBase = {
  name: "Jane Doe",
  email: "jane@example.com",
  phone: "081-234-5678",
  organization: "Acme Co.",
  position: "Engineer",
  password: "supersecret1",
};

describe("registerSchema", () => {
  it("accepts a complete, valid registration", () => {
    const parsed = registerSchema.parse({ ...validBase, tShirtSize: "L" });
    expect(parsed.name).toBe("Jane Doe");
    expect(parsed.tShirtSize).toBe("L");
  });

  it("normalizes email to trimmed lowercase", () => {
    const parsed = registerSchema.parse({ ...validBase, email: "  Jane@EXAMPLE.com " });
    expect(parsed.email).toBe("jane@example.com");
  });

  it("requires name, organization, and position", () => {
    expect(() => registerSchema.parse({ ...validBase, name: "" })).toThrow();
    expect(() => registerSchema.parse({ ...validBase, organization: "" })).toThrow();
    expect(() => registerSchema.parse({ ...validBase, position: "" })).toThrow();
  });

  it("rejects invalid emails", () => {
    expect(() => registerSchema.parse({ ...validBase, email: "not-an-email" })).toThrow();
  });

  it("rejects phone numbers with letters and accepts common formats", () => {
    expect(() => registerSchema.parse({ ...validBase, phone: "call-me" })).toThrow();
    expect(registerSchema.parse({ ...validBase, phone: "+66 (0)81 234 5678" }).phone).toBeTruthy();
  });

  it("enforces a minimum password length of 8", () => {
    expect(() => registerSchema.parse({ ...validBase, password: "short" })).toThrow();
  });

  it("treats blank optional fields as undefined", () => {
    const parsed = registerSchema.parse({ ...validBase, dietaryRequirement: "   ", note: "" });
    expect(parsed.dietaryRequirement).toBeUndefined();
    expect(parsed.note).toBeUndefined();
  });

  it("rejects an invalid t-shirt size", () => {
    expect(() => registerSchema.parse({ ...validBase, tShirtSize: "XXXL" })).toThrow();
  });
});

describe("updateRegistrationSchema", () => {
  it("makes newPassword optional but validates it when present", () => {
    const { password: _password, ...fields } = validBase;
    expect(updateRegistrationSchema.parse(fields).newPassword).toBeUndefined();
    expect(() => updateRegistrationSchema.parse({ ...fields, newPassword: "short" })).toThrow();
    expect(updateRegistrationSchema.parse({ ...fields, newPassword: "longenough1" }).newPassword).toBe(
      "longenough1",
    );
  });
});

describe("login schemas", () => {
  it("requires both fields for submission login", () => {
    expect(() => submissionLoginSchema.parse({ referenceCode: "", password: "x" })).toThrow();
    expect(submissionLoginSchema.parse({ referenceCode: "REG-ABCDEFGH", password: "x" })).toBeTruthy();
  });

  it("requires both fields for admin login", () => {
    expect(() => adminLoginSchema.parse({ username: "", password: "x" })).toThrow();
  });
});

describe("registrationListQuerySchema", () => {
  it("applies sensible defaults", () => {
    expect(registrationListQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
  });

  it("coerces numeric query strings", () => {
    expect(registrationListQuerySchema.parse({ page: "3", pageSize: "50" })).toMatchObject({
      page: 3,
      pageSize: 50,
    });
  });

  it("caps pageSize to prevent unbounded queries", () => {
    expect(() => registrationListQuerySchema.parse({ pageSize: "5000" })).toThrow();
  });
});
