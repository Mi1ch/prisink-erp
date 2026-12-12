"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { acceptInvitationAction } from "@/modules/tenancy/actions";

export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="lg"
      className="h-10"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await acceptInvitationAction(token);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Welcome aboard!");
          router.push("/dashboard");
          router.refresh();
        })
      }
    >
      {pending ? "Joining…" : "Accept invitation"}
    </Button>
  );
}
