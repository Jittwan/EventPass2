// Test environment defaults. Set before any lib module reads process.env
// (storage.ts and jwt.ts both resolve config at import / first use).
import path from "node:path";
import os from "node:os";

process.env.SESSION_SECRET ??= "test-session-secret-at-least-16-characters-long";
process.env.ADMIN_USERNAME ??= "test-admin";
process.env.ADMIN_PASSWORD ??= "test-admin-password";
process.env.STORAGE_DRIVER = "local";
process.env.UPLOAD_DIR = path.join(os.tmpdir(), "exam-register-test-uploads");
