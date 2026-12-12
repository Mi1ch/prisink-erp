import { platformDb } from "@/lib/db/platform";
import { effectiveStatus, isWritable, type SubscriptionAccess } from "./access";

export * from "./access";

/** Subscription state, enabled modules and tier limits for one business (platform tables). */
export async function loadSubscriptionAccess(businessId: string, now: Date = new Date()): Promise<SubscriptionAccess> {
  const sub = await platformDb.subscription.findUnique({
    where: { businessId },
    include: { tier: true, modules: { select: { moduleCode: true } } },
  });
  if (!sub) {
    // A business without a subscription row can only look, not act.
    return {
      status: "READ_ONLY",
      writable: false,
      trialEndsAt: null,
      trialDaysLeft: null,
      currentPeriodEnd: null,
      modules: ["CORE"],
      tierName: "—",
      maxUsers: 1,
      maxLocations: 1,
    };
  }
  const status = effectiveStatus(sub, now);
  return {
    status,
    writable: isWritable(status),
    trialEndsAt: sub.trialEndsAt,
    trialDaysLeft:
      status === "TRIALING" && sub.trialEndsAt
        ? Math.max(0, Math.ceil((sub.trialEndsAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)))
        : null,
    currentPeriodEnd: sub.currentPeriodEnd,
    modules: sub.modules.map((m) => m.moduleCode),
    tierName: sub.tier.name,
    maxUsers: sub.tier.includedUsers === null ? null : sub.tier.includedUsers + sub.extraUsers,
    maxLocations: sub.tier.includedLocations,
  };
}
