"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { signInSchema } from "@/lib/auth/schemas";

type Values = z.input<typeof signInSchema>;

export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });

  async function onSubmit(values: Values) {
    setError(null);
    const { error: authError } = await authClient.signIn.email({
      email: values.email.trim().toLowerCase(),
      password: values.password,
      callbackURL: next,
    });
    if (authError) {
      if (authError.code === "EMAIL_NOT_VERIFIED") {
        router.push(`/check-email?email=${encodeURIComponent(values.email)}&resent=1`);
        return;
      }
      setError(authError.status === 429 ? "Too many attempts. Wait a minute and try again." : "Wrong email or password.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField control={form.control} name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <TextField control={form.control} name="password" label="Password" type="password" autoComplete="current-password" />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-10 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
        <Link href="/forgot-password" className="text-center text-sm text-muted-foreground hover:text-foreground hover:underline">
          Forgot your password?
        </Link>
      </FieldGroup>
    </form>
  );
}
