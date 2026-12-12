import { HammerIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "./page-header";

const PHASES: Record<number, string> = {
  2: "Phase 2 — Inventory & products",
  3: "Phase 3 — Sales & customers",
  4: "Phase 4 — Purchases, expenses & accounting",
  5: "Phase 5 — Subscriptions & admin",
};

export function ComingSoon({ title, phase, description }: { title: string; phase: number; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <CardContent className="flex flex-col items-start gap-3 py-8">
          <HammerIcon className="size-8" style={{ color: "var(--brand-orange)" }} aria-hidden />
          <p className="font-medium">Coming in {PHASES[phase]}</p>
          <p className="max-w-prose text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </>
  );
}
