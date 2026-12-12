import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/lib/auth/context";
import { ROLE_LABELS } from "@/lib/permissions";
import { previewInvitation } from "@/modules/tenancy/invitations";
import { AcceptInvitation } from "./accept";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invitation, user] = await Promise.all([previewInvitation(token), getSessionUser()]);

  if (!invitation || invitation.status !== "PENDING") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Invitation not valid</CardTitle>
          <CardDescription>
            {invitation?.status === "ACCEPTED"
              ? "This invitation has already been accepted."
              : "This invitation link has expired or was cancelled. Ask the business owner to send a new one."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            Go to sign in
          </Link>
        </CardContent>
      </Card>
    );
  }

  const next = `/invite/${token}`;
  const emailMatches = user?.email.toLowerCase() === invitation.email.toLowerCase();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Join {invitation.businessName}</CardTitle>
        <CardDescription>
          You&apos;ve been invited as <span className="font-medium text-foreground">{ROLE_LABELS[invitation.role]}</span> using{" "}
          <span className="font-medium text-foreground">{invitation.email}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!user && (
          <>
            <Button asChild size="lg" className="h-10">
              <Link href={`/sign-up?next=${encodeURIComponent(next)}&email=${encodeURIComponent(invitation.email)}`}>Create an account</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-10">
              <Link href={`/sign-in?next=${encodeURIComponent(next)}`}>I already have an account</Link>
            </Button>
          </>
        )}
        {user && emailMatches && <AcceptInvitation token={token} />}
        {user && !emailMatches && (
          <p className="text-sm text-muted-foreground">
            You&apos;re signed in as {user.email}. Sign out and sign in with {invitation.email} to accept this invitation.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
