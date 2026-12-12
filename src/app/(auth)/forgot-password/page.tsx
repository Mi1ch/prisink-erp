"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { forgotPasswordSchema } from "@/lib/auth/schemas";

type Values = z.input<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  async function onSubmit(values: Values) {
    setError(null);
    const email = values.email.trim().toLowerCase();
    const { error: authError } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    if (authError?.status === 429) {
      setError("Too many requests. Wait a few minutes and try again.");
      return;
    }
    // Same message whether or not the account exists, so emails can't be probed.
    setSentTo(email);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>
          {sentTo ? `If an account exists for ${sentTo}, we've emailed a reset link.` : "We'll email you a link to choose a new password."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!sentTo && (
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <TextField control={form.control} name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="h-10 w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Sending…" : "Send reset link"}
              </Button>
            </FieldGroup>
          </form>
        )}
        <Link href="/sign-in" className="text-center text-sm font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </CardContent>
    </Card>
  );
}
