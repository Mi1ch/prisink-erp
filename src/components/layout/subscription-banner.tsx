import Link from "next/link";
import type { SubscriptionAccess } from "@/lib/modules/access";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Trial / grace / read-only notice shown above every tenant page (spec §4.10). */
export function SubscriptionBanner({ access, canManageBilling }: { access: SubscriptionAccess; canManageBilling: boolean }) {
  let tone: "info" | "warning" | "danger";
  let message: string;

  switch (access.status) {
    case "TRIALING": {
      if (!access.trialEndsAt || access.trialDaysLeft === null) return null;
      const daysLeft = access.trialDaysLeft;
      tone = daysLeft <= 3 ? "warning" : "info";
      message = `Free trial: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left (ends ${formatDate(access.trialEndsAt)}).`;
      break;
    }
    case "GRACE":
      tone = "warning";
      message = "Your subscription payment is overdue. Renew within the grace period to keep recording sales.";
      break;
    case "READ_ONLY":
      tone = "danger";
      message = "This business is read-only: you can view and export data, but not record new transactions.";
      break;
    case "SUSPENDED":
      tone = "danger";
      message = "This business has been suspended. Contact Prisink support.";
      break;
    default:
      return null;
  }

  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm",
        tone === "info" && "bg-secondary text-secondary-foreground",
        tone === "warning" && "bg-accent text-accent-foreground",
        tone === "danger" && "bg-destructive text-white",
      )}
    >
      <span>{message}</span>
      {canManageBilling && access.status !== "SUSPENDED" && (
        <Link href="/billing" className="font-semibold underline underline-offset-2">
          {access.status === "TRIALING" ? "Choose a plan" : "Renew now"}
        </Link>
      )}
    </div>
  );
}
