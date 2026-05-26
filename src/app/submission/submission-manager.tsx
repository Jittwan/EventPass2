"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Download, FileText, Loader2, LogOut, Trash2, UploadCloud } from "lucide-react";
import { updateRegistrationSchema } from "@/lib/validations";
import { api, FetchError } from "@/lib/fetcher";
import { RegistrationFields } from "@/components/registration-fields";
import { FilePicker } from "@/components/file-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { formatBytes, formatDateTime } from "@/lib/utils";

type SubmissionDocument = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string | Date;
};

type Registration = {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
  position: string;
  dietaryRequirement: string | null;
  tShirtSize: string | null;
  note: string | null;
  createdAt: string | Date;
  documents: SubmissionDocument[];
};

const editSchema = updateRegistrationSchema
  .extend({ confirmNewPassword: z.string().optional() })
  .refine((d) => !d.newPassword || d.newPassword === d.confirmNewPassword, {
    path: ["confirmNewPassword"],
    message: "Passwords do not match",
  });

const FIELD_KEYS = [
  "name",
  "email",
  "phone",
  "organization",
  "position",
  "dietaryRequirement",
  "tShirtSize",
  "note",
] as const;

export function SubmissionManager({ initial }: { initial: Registration }) {
  const router = useRouter();
  const { toast } = useToast();
  const [newFiles, setNewFiles] = React.useState<File[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<SubmissionDocument | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const form = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: initial.name,
      email: initial.email,
      phone: initial.phone,
      organization: initial.organization,
      position: initial.position,
      dietaryRequirement: initial.dietaryRequirement ?? "",
      tShirtSize: initial.tShirtSize ?? "",
      note: initial.note ?? "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  async function onSave(values: Record<string, unknown>) {
    const payload: Record<string, unknown> = {};
    for (const key of FIELD_KEYS) payload[key] = values[key] ?? "";
    if (values.newPassword) payload.newPassword = values.newPassword;

    try {
      await api.patch("/api/submission", payload);
      toast({ variant: "success", title: "Saved", description: "Your details were updated." });
      reset({ ...(values as object), newPassword: "", confirmNewPassword: "" } as never);
      router.refresh();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not save",
        description: err instanceof FetchError ? err.message : "Something went wrong.",
      });
    }
  }

  async function uploadDocuments() {
    if (newFiles.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const file of newFiles) fd.append("files", file);
      const res = await fetch("/api/submission/documents", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Upload failed");
      toast({ variant: "success", title: "Documents uploaded" });
      setNewFiles([]);
      router.refresh();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/submission/documents/${deleteTarget.id}`);
      toast({ variant: "success", title: "Document removed" });
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not delete",
        description: err instanceof FetchError ? err.message : "Something went wrong.",
      });
    } finally {
      setDeleting(false);
    }
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await api.post("/api/submission/logout", {});
    } catch {
      /* ignore — clearing the cookie client-side via redirect is enough */
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your submission</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            Reference code
            <Badge variant="secondary" className="font-mono">
              {initial.referenceCode}
            </Badge>
          </p>
        </div>
        <Button variant="outline" onClick={logout} disabled={loggingOut}>
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSave)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
            <CardDescription>Edit any field and save your changes.</CardDescription>
          </CardHeader>
          <CardContent>
            <RegistrationFields register={register} errors={errors} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Leave blank to keep your current password.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="newPassword">New password</Label>
              <Input id="newPassword" type="password" autoComplete="new-password" {...register("newPassword")} />
              {typeof errors.newPassword?.message === "string" && (
                <p className="mt-1 text-xs text-destructive">{errors.newPassword.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="confirmNewPassword">Confirm new password</Label>
              <Input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmNewPassword")}
              />
              {typeof errors.confirmNewPassword?.message === "string" && (
                <p className="mt-1 text-xs text-destructive">{errors.confirmNewPassword.message}</p>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </CardFooter>
        </Card>
      </form>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Download, remove, or add supporting documents.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {initial.documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No documents yet"
              description="Add your supporting documents below."
            />
          ) : (
            <ul className="divide-y rounded-md border">
              {initial.documents.map((doc) => (
                <li key={doc.id} className="flex items-center gap-3 p-3 text-sm">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{doc.originalName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(doc.size)} · added {formatDateTime(doc.createdAt)}
                    </p>
                  </div>
                  <a
                    href={`${doc.url}?download=1`}
                    className="shrink-0 rounded p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={`Download ${doc.originalName}`}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    className="shrink-0 rounded p-1.5 text-muted-foreground hover:text-destructive"
                    aria-label={`Delete ${doc.originalName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-3 rounded-md border border-dashed p-4">
            <p className="text-sm font-medium">Add documents</p>
            <FilePicker
              files={newFiles}
              onChange={setNewFiles}
              existingCount={initial.documents.length}
              disabled={uploading}
            />
            {newFiles.length > 0 && (
              <Button type="button" onClick={uploadDocuments} disabled={uploading}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                Upload {newFiles.length} file{newFiles.length === 1 ? "" : "s"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this document?"
        description={deleteTarget ? `"${deleteTarget.originalName}" will be permanently removed.` : ""}
        confirmLabel="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </main>
  );
}
