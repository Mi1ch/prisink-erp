import type { Metadata } from "next";
import Link from "next/link";
import { MailCheckIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResendVerification } from "./resend";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; resent?: string }> }) {
  const { email, resent } = await searchParams;
  return (
    <Card>
      <CardHeader>
        <MailCheckIcon className="mb-2 size-8 text-primary" aria-hidden />
        <CardTitle className="text-xl">Check your email</CardTitle>
        <CardDescription>
          {resent ? "Your email address isn't confirmed yet. We've sent a new link" : "We've sent a confirmation link"}
          {email ? (
            <>
              {" "}
              to <span className="font-medium text-foreground">{email}</span>
            </>
          ) : null}
          . Open it on this device to continue.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>Can&apos;t find it? Check your spam or promotions folder. The link is valid for 24 hours.</p>
        {email && <ResendVerification email={email} />}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </CardContent>
    </Card>
  );
}
