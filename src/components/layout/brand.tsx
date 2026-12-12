import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- static SVG, no optimisation needed
  return <img src="/brand/logo.svg" alt="" aria-hidden className={cn("size-8 shrink-0", className)} />;
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <BrandMark />
      <span>
        Prisink <span className="text-primary">ERP</span>
      </span>
    </span>
  );
}
