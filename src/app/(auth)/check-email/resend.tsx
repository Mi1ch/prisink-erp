"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function ResendVerification({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  async function resend() {
    setBusy(true);
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/register-business" });
    setBusy(false);
    if (error) toast.error(error.status === 429 ? "Please wait a few minutes before asking again." : "We couldn't send the email. Try again.");
    else toast.success("A new confirmation link is on its way.");
  }
  return (
    <Button variant="outline" size="lg" className="h-10" onClick={resend} disabled={busy}>
      {busy ? "Sending…" : "Send the link again"}
    </Button>
  );
}
