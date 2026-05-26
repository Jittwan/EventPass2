"use client";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { T_SHIRT_SIZES } from "@/lib/constants";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Props = {
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
};

function FieldError({ message }: { message?: unknown }) {
  if (typeof message !== "string" || !message) return null;
  return <p className="mt-1 text-xs text-destructive">{message}</p>;
}

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The registrant detail fields shared by the public registration form and the
 * "manage submission" editor, wired to a react-hook-form instance.
 */
export function RegistrationFields({ register, errors }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor="name">Full name *</Label>
        <Input id="name" autoComplete="name" {...register("name")} />
        <FieldError message={errors.name?.message} />
      </div>

      <div>
        <Label htmlFor="email">Email *</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        <FieldError message={errors.email?.message} />
      </div>

      <div>
        <Label htmlFor="phone">Phone *</Label>
        <Input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
        <FieldError message={errors.phone?.message} />
      </div>

      <div>
        <Label htmlFor="organization">Organization *</Label>
        <Input id="organization" autoComplete="organization" {...register("organization")} />
        <FieldError message={errors.organization?.message} />
      </div>

      <div>
        <Label htmlFor="position">Position / role *</Label>
        <Input id="position" autoComplete="organization-title" {...register("position")} />
        <FieldError message={errors.position?.message} />
      </div>

      <div>
        <Label htmlFor="dietaryRequirement">Dietary requirement</Label>
        <Input
          id="dietaryRequirement"
          placeholder="e.g. Vegetarian, Halal, none"
          {...register("dietaryRequirement")}
        />
        <FieldError message={errors.dietaryRequirement?.message} />
      </div>

      <div>
        <Label htmlFor="tShirtSize">T-shirt size</Label>
        <select id="tShirtSize" className={cn(selectClass)} defaultValue="" {...register("tShirtSize")}>
          <option value="">— Select —</option>
          {T_SHIRT_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <FieldError message={errors.tShirtSize?.message} />
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="note">Anything else we should know?</Label>
        <Textarea id="note" rows={3} {...register("note")} />
        <FieldError message={errors.note?.message} />
      </div>
    </div>
  );
}
