import { z } from "zod";
import { T_SHIRT_SIZES } from "./constants";

/** Treat empty/whitespace-only form values as "not provided". */
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

/**
 * Fields a registrant supplies — shared by the create and edit flows.
 * "name, email, phone, organization, position" are required; the rest are the
 * kind of optional details a real event collects.
 */
export const registrationFieldsSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("Invalid email").max(255),
  phone: z
    .string()
    .trim()
    .min(6, "Phone number is too short")
    .max(30)
    .regex(/^[0-9+\-() ]+$/, "Phone may only contain digits and + - ( )"),
  organization: z.string().trim().min(1, "Organization is required").max(200),
  position: z.string().trim().min(1, "Position is required").max(150),
  dietaryRequirement: optionalText(255),
  tShirtSize: z.preprocess(emptyToUndefined, z.enum(T_SHIRT_SIZES).optional()),
  note: optionalText(1000),
});

export type RegistrationFields = z.infer<typeof registrationFieldsSchema>;

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long"); // bcrypt truncates beyond 72 bytes

/** Body of POST /api/register (the non-file fields). */
export const registerSchema = registrationFieldsSchema.extend({
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** Body of PATCH /api/submission — all editable fields + optional new password. */
export const updateRegistrationSchema = registrationFieldsSchema.extend({
  newPassword: z.preprocess(emptyToUndefined, passwordSchema.optional()),
});

export type UpdateRegistrationInput = z.infer<typeof updateRegistrationSchema>;

/** Body of POST /api/submission/login. */
export const submissionLoginSchema = z.object({
  referenceCode: z.string().trim().min(1, "Reference code is required").max(40),
  password: z.string().min(1, "Password is required").max(72),
});

export type SubmissionLoginInput = z.infer<typeof submissionLoginSchema>;

/** Body of POST /api/admin/login. */
export const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(100),
  password: z.string().min(1, "Password is required").max(200),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

/** Query params for the admin registration list. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export const registrationListQuerySchema = paginationSchema.extend({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
});

export type RegistrationListQuery = z.infer<typeof registrationListQuerySchema>;
