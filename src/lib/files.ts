import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "./constants";
import { ApiError } from "./api-response";
import type { FileInput } from "./storage";

const MAX_MB = Math.round(MAX_FILE_SIZE / (1024 * 1024));

/** Throw a 400 ApiError if the uploaded file violates size/type policy. */
export function assertValidUpload(file: File): void {
  if (file.size === 0) {
    throw new ApiError(400, `File "${file.name}" is empty`);
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError(400, `File "${file.name}" exceeds the ${MAX_MB}MB limit`);
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    throw new ApiError(
      400,
      `File type "${file.type || "unknown"}" is not allowed for "${file.name}"`,
    );
  }
}

/** Read a web File into the buffer shape StorageProvider.save expects. */
export async function toFileInput(file: File): Promise<FileInput> {
  const buffer = Buffer.from(await file.arrayBuffer());
  return { buffer, originalName: file.name, mimeType: file.type };
}

/** Pull non-empty File entries out of a multipart form field. */
export function getUploadFiles(formData: FormData, field = "files"): File[] {
  return formData
    .getAll(field)
    .filter((v): v is File => v instanceof File && v.size > 0);
}
