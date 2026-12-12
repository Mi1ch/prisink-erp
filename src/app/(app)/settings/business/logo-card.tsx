"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { uploadLogoAction } from "@/modules/tenancy/actions";

export function LogoCard({ hasLogo, logoVersion, canEdit }: { hasLogo: boolean; logoVersion: string; canEdit: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("The logo must be smaller than 2 MB.");
      return;
    }
    const data = new FormData();
    data.set("logo", file);
    startTransition(async () => {
      const result = await uploadLogoAction(data);
      if (!result.ok) toast.error(result.error);
      else {
        toast.success("Logo updated.");
        router.refresh();
      }
    });
  }

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Logo</CardTitle>
        <CardDescription>Shown on receipts and invoices.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        <div className="flex size-32 items-center justify-center overflow-hidden rounded-lg border bg-muted">
          {hasLogo ? (
            // eslint-disable-next-line @next/next/no-img-element -- private, per-tenant image
            <img src={`/api/business-logo?v=${encodeURIComponent(logoVersion)}`} alt="Business logo" className="size-full object-contain" />
          ) : (
            <ImageIcon className="size-8 text-muted-foreground" aria-hidden />
          )}
        </div>
        {canEdit && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
            <Button variant="outline" size="lg" onClick={() => input.current?.click()} disabled={pending}>
              {pending ? "Uploading…" : hasLogo ? "Change logo" : "Upload logo"}
            </Button>
            <p className="text-xs text-muted-foreground">PNG, JPG or WebP, up to 2 MB.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
