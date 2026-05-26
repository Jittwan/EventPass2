// Shared, environment-independent constants.

export const EVENT_NAME =
  process.env.NEXT_PUBLIC_EVENT_NAME ?? "CMD AI Adoption Exam 2026";

// Upload limits — enforced both client-side (UX) and server-side (security).
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per file
export const MAX_FILES_PER_REGISTRATION = 10;

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ALLOWED_FILE_EXTENSIONS = [
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".doc",
  ".docx",
];

export const T_SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

// Cookie names for the two JWT sessions.
export const ADMIN_COOKIE = "admin_session";
export const SUBMISSION_COOKIE = "submission_session";

// Session lifetime in seconds (8 hours).
export const SESSION_MAX_AGE = 8 * 60 * 60;
