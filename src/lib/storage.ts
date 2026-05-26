import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Storage abstraction.
 *
 * Files are referenced everywhere by an opaque `key` (stored on Document).
 * Swapping local disk for S3/GCS means writing one more StorageProvider and
 * pointing STORAGE_DRIVER at it — no caller changes required.
 */
export interface FileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export interface StorageProvider {
  /** Persist a file and return the key used to retrieve/delete it later. */
  save(file: FileInput): Promise<{ key: string }>;
  /** Load file bytes by key. */
  read(key: string): Promise<Buffer>;
  /** Remove a file by key. Missing files are ignored. */
  delete(key: string): Promise<void>;
}

function safeBaseName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase().slice(0, 12);
  const base = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
  return `${base || "file"}${ext}`;
}

/** Stores files on the local filesystem under UPLOAD_DIR. Good for dev/VPS. */
class LocalStorageProvider implements StorageProvider {
  private readonly baseDir: string;

  constructor(uploadDir: string) {
    this.baseDir = path.resolve(process.cwd(), uploadDir);
  }

  private resolveKey(key: string): string {
    const resolved = path.resolve(this.baseDir, key);
    // Guard against path traversal (e.g. key = "../../etc/passwd").
    if (resolved !== this.baseDir && !resolved.startsWith(this.baseDir + path.sep)) {
      throw new Error("Invalid storage key");
    }
    return resolved;
  }

  async save(file: FileInput): Promise<{ key: string }> {
    const key = `${randomUUID()}-${safeBaseName(file.originalName)}`;
    const dest = this.resolveKey(key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, file.buffer);
    return { key };
  }

  async read(key: string): Promise<Buffer> {
    return fs.readFile(this.resolveKey(key));
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.resolveKey(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }
}

/**
 * Placeholder for a cloud adapter (S3, GCS, Cloudflare R2, ...).
 *
 * To enable: install the SDK, implement the three methods using a bucket from
 * env (e.g. S3_BUCKET / S3_REGION / credentials), then set STORAGE_DRIVER=cloud.
 * Because callers only use the StorageProvider interface, nothing else changes.
 */
class CloudStorageProvider implements StorageProvider {
  private fail(): never {
    throw new Error(
      "STORAGE_DRIVER=cloud is selected but no cloud adapter is implemented. " +
        "Implement CloudStorageProvider in src/lib/storage.ts.",
    );
  }
  async save(): Promise<{ key: string }> {
    this.fail();
  }
  async read(): Promise<Buffer> {
    this.fail();
  }
  async delete(): Promise<void> {
    this.fail();
  }
}

let instance: StorageProvider | null = null;

/** Return the active storage provider (singleton), chosen by STORAGE_DRIVER. */
export function getStorage(): StorageProvider {
  if (instance) return instance;
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "cloud") {
    instance = new CloudStorageProvider();
  } else {
    instance = new LocalStorageProvider(process.env.UPLOAD_DIR ?? "./storage/uploads");
  }
  return instance;
}
