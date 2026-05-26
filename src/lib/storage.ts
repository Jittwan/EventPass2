import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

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
 * Stores files in a private Supabase Storage bucket. Use this on serverless
 * hosts (Vercel) where the local filesystem is read-only/ephemeral.
 *
 * Auth uses the service-role key (server-only) so it bypasses RLS; files are
 * never exposed publicly — they are streamed through /api/files/[id], which
 * enforces ownership/admin access.
 *
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optionally
 * SUPABASE_STORAGE_BUCKET (defaults to "documents").
 */
class SupabaseStorageProvider implements StorageProvider {
  private readonly client: SupabaseClient;
  private readonly bucket: string;
  private bucketReady?: Promise<void>;

  constructor() {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error(
        "STORAGE_DRIVER=cloud requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      );
    }
    this.client = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    this.bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "documents";
  }

  /** Create the bucket on first use if it doesn't exist (memoized per process). */
  private ensureBucket(): Promise<void> {
    if (!this.bucketReady) {
      this.bucketReady = (async () => {
        const { data } = await this.client.storage.getBucket(this.bucket);
        if (!data) {
          const { error } = await this.client.storage.createBucket(this.bucket, {
            public: false,
            fileSizeLimit: 10 * 1024 * 1024,
          });
          // Ignore a races where another invocation created it first.
          if (error && !/already exists/i.test(error.message)) throw error;
        }
      })().catch((err) => {
        // Don't cache a failed check — allow the next call to retry.
        this.bucketReady = undefined;
        throw err;
      });
    }
    return this.bucketReady;
  }

  async save(file: FileInput): Promise<{ key: string }> {
    await this.ensureBucket();
    const key = `${randomUUID()}-${safeBaseName(file.originalName)}`;
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(key, file.buffer, { contentType: file.mimeType, upsert: false });
    if (error) throw error;
    return { key };
  }

  async read(key: string): Promise<Buffer> {
    const { data, error } = await this.client.storage.from(this.bucket).download(key);
    if (error || !data) throw error ?? new Error("File not found");
    return Buffer.from(await data.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    const { error } = await this.client.storage.from(this.bucket).remove([key]);
    if (error) throw error;
  }
}

let instance: StorageProvider | null = null;

/** Return the active storage provider (singleton), chosen by STORAGE_DRIVER. */
export function getStorage(): StorageProvider {
  if (instance) return instance;
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "cloud") {
    instance = new SupabaseStorageProvider();
  } else {
    instance = new LocalStorageProvider(process.env.UPLOAD_DIR ?? "./storage/uploads");
  }
  return instance;
}
