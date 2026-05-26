"use client";
import * as React from "react";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatBytes } from "@/lib/utils";
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_FILE_SIZE,
  MAX_FILES_PER_REGISTRATION,
} from "@/lib/constants";

const MAX_MB = Math.round(MAX_FILE_SIZE / (1024 * 1024));

function extensionOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

type Props = {
  /** Files queued for upload (controlled). */
  files: File[];
  onChange: (files: File[]) => void;
  /** How many documents already exist (so we respect the per-registration cap). */
  existingCount?: number;
  disabled?: boolean;
};

/**
 * Multi-file picker with client-side validation (type/size/count). The server
 * re-validates everything in src/lib/files.ts — this is purely for fast feedback.
 */
export function FilePicker({ files, onChange, existingCount = 0, disabled }: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const remaining = MAX_FILES_PER_REGISTRATION - existingCount - files.length;

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const accepted: File[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(incoming)) {
      const ext = extensionOf(file.name);
      if (!ALLOWED_FILE_EXTENSIONS.includes(ext)) {
        rejected.push(`${file.name} (unsupported type)`);
      } else if (file.size === 0) {
        rejected.push(`${file.name} (empty)`);
      } else if (file.size > MAX_FILE_SIZE) {
        rejected.push(`${file.name} (over ${MAX_MB}MB)`);
      } else if (files.some((f) => f.name === file.name && f.size === file.size)) {
        // Silently skip exact duplicates already queued.
      } else {
        accepted.push(file);
      }
    }

    let next = [...files, ...accepted];
    if (next.length > MAX_FILES_PER_REGISTRATION - existingCount) {
      next = next.slice(0, MAX_FILES_PER_REGISTRATION - existingCount);
      rejected.push(`Only ${MAX_FILES_PER_REGISTRATION} documents allowed in total`);
    }
    onChange(next);

    if (rejected.length) {
      toast({
        variant: "destructive",
        title: "Some files were not added",
        description: rejected.join(", "),
      });
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeAt(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_EXTENSIONS.join(",")}
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
        disabled={disabled}
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || remaining <= 0}
      >
        <Paperclip className="h-4 w-4" /> Add documents
      </Button>
      <p className="text-xs text-muted-foreground">
        PDF, Word, or images up to {MAX_MB}MB each. {Math.max(remaining, 0)} slot
        {remaining === 1 ? "" : "s"} left.
      </p>

      {files.length > 0 && (
        <ul className="divide-y rounded-md border">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 p-2.5 text-sm">
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(file.size)}</span>
              <button
                type="button"
                onClick={() => removeAt(index)}
                disabled={disabled}
                className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive disabled:opacity-50"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
