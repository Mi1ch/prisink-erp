import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/register-business";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>Start a 14-day free trial. No payment needed.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SignUpForm next={safeNext} defaultEmail={email} />
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href={`/sign-in${next ? `?next=${encodeURIComponent(safeNext)}` : ""}`} className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
