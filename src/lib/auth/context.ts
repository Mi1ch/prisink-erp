import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { MembershipRole, PriceEntryMode, TaxRegime } from "@prisma/client";
import { appDb } from "@/lib/db/client";
import { withTenant, withUser } from "@/lib/db/tenant";
import { loadSubscriptionAccess, type SubscriptionAccess } from "@/lib/modules";
import type { AuthzSubject, LocationScope } from "@/lib/permissions";
import { auth } from "./auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  sessionId: string;
  activeBusinessId: string | null;
}

export interface MembershipSummary {
  businessId: string;
  businessName: string;
  role: MembershipRole;
}

export interface AppContext extends AuthzSubject, LocationScope {
  user: SessionUser;
  business: {
    id: string;
    name: string;
    tradingName: string | null;
    logoKey: string | null;
    taxRegime: TaxRegime;
    priceEntryMode: PriceEntryMode;
    currency: string;
  };
  membershipId: string;
  memberships: MembershipSummary[];
  access: SubscriptionAccess;
}

/** The signed-in user, or null. Cached per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    sessionId: session.session.id,
    activeBusinessId: (session.session.activeBusinessId as string | null | undefined) ?? null,
  };
});

export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** The user's active memberships across all businesses (RLS: own rows only). */
export async function listMemberships(userId: string): Promise<MembershipSummary[]> {
  const rows = await withUser(userId, (tx) =>
    tx.membership.findMany({
      where: { userId, status: "ACTIVE" },
      select: { businessId: true, role: true, business: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  );
  return rows.map((m) => ({ businessId: m.businessId, businessName: m.business.name, role: m.role }));
}

/** Makes `businessId` the active business for this session. Caller must check membership. */
export async function setActiveBusiness(sessionId: string, businessId: string): Promise<void> {
  await appDb.session.update({ where: { id: sessionId }, data: { activeBusinessId: businessId } });
}

/**
 * Everything a tenant page or action needs: user, active business, role, location scope,
 * subscription state and enabled modules. Redirects to sign-in or onboarding when missing.
 * Cached per request.
 */
export const getAppContext = cache(async (): Promise<AppContext> => {
  const user = await requireSessionUser();
  const memberships = await listMemberships(user.id);
  if (memberships.length === 0) redirect("/register-business");

  let active = memberships.find((m) => m.businessId === user.activeBusinessId);
  if (!active) {
    active = memberships[0]!;
    await setActiveBusiness(user.sessionId, active.businessId);
  }

  const scope = { businessId: active.businessId, userId: user.id };
  const [{ membership, business }, access] = await Promise.all([
    withTenant(scope, async (tx) => {
      const membership = await tx.membership.findUniqueOrThrow({
        where: { businessId_userId: { businessId: scope.businessId, userId: user.id } },
        include: { locations: { select: { locationId: true } } },
      });
      const business = await tx.business.findUniqueOrThrow({
        where: { id: scope.businessId },
        select: { id: true, name: true, tradingName: true, logoKey: true, taxRegime: true, priceEntryMode: true, currency: true },
      });
      return { membership, business };
    }),
    loadSubscriptionAccess(active.businessId),
  ]);

  return {
    user: { ...user, activeBusinessId: active.businessId },
    business,
    membershipId: membership.id,
    memberships,
    role: membership.role,
    allLocations: membership.allLocations,
    locationIds: membership.locations.map((l) => l.locationId),
    modules: access.modules,
    writable: access.writable,
    access,
  };
});
