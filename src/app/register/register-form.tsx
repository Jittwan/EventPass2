"use client";
import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { registerSchema } from "@/lib/validations";
import { RegistrationFields } from "@/components/registration-fields";
import { FilePicker } from "@/components/file-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const formSchema = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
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

export function RegisterForm() {
  const { toast } = useToast();
  const [files, setFiles] = React.useState<File[]>([]);
  const [result, setResult] = React.useState<{ referenceCode: string } | null>(null);

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      organization: "",
      position: "",
      dietaryRequirement: "",
      tShirtSize: "",
      note: "",
      password: "",
      confirmPassword: "",
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  async function onSubmit(values: Record<string, unknown>) {
    const fd = new FormData();
    for (const key of FIELD_KEYS) {
      const value = values[key];
      if (value !== undefined && value !== null && value !== "") {
        fd.append(key, String(value));
      }
    }
    fd.append("password", String(values.password));
    for (const file of files) fd.append("files", file);

    const res = await fetch("/api/register", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast({
        variant: "destructive",
        title: "Registration failed",
        description: data?.error ?? "Please check your details and try again.",
      });
      return;
    }
    setResult({ referenceCode: data.referenceCode });
  }

  async function copyCode() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.referenceCode);
      toast({ variant: "success", title: "Reference code copied" });
    } catch {
      /* clipboard may be blocked; the code is visible on screen anyway */
    }
  }

  if (result) {
    return (
      <Card className="border-emerald-200">
        <CardHeader className="items-center text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-600" />
          <CardTitle className="mt-2">You&apos;re registered!</CardTitle>
          <CardDescription>
            Save your reference code and password — you&apos;ll need both to return and edit
            your submission.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-4 text-center">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Your reference code
            </p>
            <div className="mt-1 flex items-center justify-center gap-2">
              <span className="text-2xl font-bold tracking-wider">{result.referenceCode}</span>
              <button
                type="button"
                onClick={copyCode}
                className="rounded p-1 text-muted-foreground hover:text-foreground"
                aria-label="Copy reference code"
              >
                <Copy className="h-5 w-5" />
              </button>
            </div>
          </div>
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            We don&apos;t store your password in readable form and can&apos;t recover it. Keep it
            safe.
          </p>
        </CardContent>
        <CardFooter className="flex-col gap-2 sm:flex-row">
          <Button asChild className="w-full">
            <Link href="/submission">
              Manage my submission <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Back to home</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registration form</CardTitle>
        <CardDescription>Fields marked * are required.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-6">
          <RegistrationFields register={register} errors={errors} />

          <div className="space-y-3">
            <Label>Supporting documents</Label>
            <FilePicker files={files} onChange={setFiles} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {typeof errors.password?.message === "string" && (
                <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm password *</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
              />
              {typeof errors.confirmPassword?.message === "string" && (
                <p className="mt-1 text-xs text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit registration
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
