import { describe, it, expect, afterAll } from "vitest";
import { promises as fs } from "node:fs";
import { getStorage } from "@/lib/storage";

const storage = getStorage();

afterAll(async () => {
  await fs.rm(process.env.UPLOAD_DIR!, { recursive: true, force: true }).catch(() => {});
});

describe("local file storage", () => {
  it("saves and reads back identical bytes", async () => {
    const buffer = Buffer.from("supporting document contents");
    const { key } = await storage.save({
      buffer,
      originalName: "résumé final.pdf",
      mimeType: "application/pdf",
    });
    const read = await storage.read(key);
    expect(read.equals(buffer)).toBe(true);
  });

  it("produces a unique, sanitized key per file", async () => {
    const file = { buffer: Buffer.from("x"), originalName: "../weird name.PDF", mimeType: "application/pdf" };
    const a = await storage.save(file);
    const b = await storage.save(file);
    expect(a.key).not.toBe(b.key);
    // No path separators or traversal sequences survive in the key.
    expect(a.key).not.toContain("/");
    expect(a.key).not.toContain("..");
  });

  it("deletes a file and treats a missing file as a no-op", async () => {
    const { key } = await storage.save({
      buffer: Buffer.from("temp"),
      originalName: "temp.txt",
      mimeType: "text/plain",
    });
    await storage.delete(key);
    await expect(storage.read(key)).rejects.toThrow();
    // Deleting again must not throw.
    await expect(storage.delete(key)).resolves.toBeUndefined();
  });

  it("rejects path-traversal keys", async () => {
    await expect(storage.read("../../etc/passwd")).rejects.toThrow(/Invalid storage key/);
    await expect(storage.delete("../../etc/passwd")).rejects.toThrow(/Invalid storage key/);
  });
});
