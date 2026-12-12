import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const { next, reset } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign in</CardTitle>
        <CardDescription>Welcome back. Sign in to your business.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {reset === "1" && (
          <p className="rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            Your password has been changed. Sign in with the new password.
          </p>
        )}
        <SignInForm next={safeNext} />
        <p className="text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href={`/sign-up${next ? `?next=${encodeURIComponent(safeNext)}` : ""}`} className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
