"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { submissionLoginSchema, type SubmissionLoginInput } from "@/lib/validations";
import { api, FetchError } from "@/lib/fetcher";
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

export function SubmissionLoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SubmissionLoginInput>({
    resolver: zodResolver(submissionLoginSchema),
    defaultValues: { referenceCode: "", password: "" },
  });

  async function onSubmit(values: SubmissionLoginInput) {
    try {
      await api.post("/api/submission/login", values);
      router.push("/submission");
      router.refresh();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Sign in failed",
        description: err instanceof FetchError ? err.message : "Something went wrong.",
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manage your submission</CardTitle>
        <CardDescription>Enter the reference code and password from your registration.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="referenceCode">Reference code</Label>
            <Input
              id="referenceCode"
              placeholder="REG-XXXXXXXX"
              autoCapitalize="characters"
              {...register("referenceCode")}
            />
            {errors.referenceCode && (
              <p className="mt-1 text-xs text-destructive">{errors.referenceCode.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="current-password" {...register("password")} />
            {errors.password && (
              <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
