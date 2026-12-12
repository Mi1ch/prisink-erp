"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { signUpSchema } from "@/lib/auth/schemas";

type Values = z.input<typeof signUpSchema>;

export function SignUpForm({ next, defaultEmail }: { next: string; defaultEmail?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: defaultEmail ?? "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setError(null);
    const email = values.email.trim().toLowerCase();
    const { error: authError } = await authClient.signUp.email({
      name: values.name.trim(),
      email,
      password: values.password,
      callbackURL: next,
    });
    if (authError) {
      setError(
        authError.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : authError.code === "USER_ALREADY_EXISTS" || authError.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
            ? "An account with this email already exists. Sign in instead."
            : (authError.message ?? "We couldn't create your account. Please try again."),
      );
      return;
    }
    router.push(`/check-email?email=${encodeURIComponent(email)}`);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField control={form.control} name="name" label="Your full name" autoComplete="name" />
        <TextField control={form.control} name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description="At least 8 characters, with letters and a number."
        />
        <TextField control={form.control} name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-10 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </FieldGroup>
    </form>
  );
}
