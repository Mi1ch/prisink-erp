import "server-only";
import { notFound, redirect } from "next/navigation";
import { checkAction, ACTIONS, type ActionName } from "@/lib/permissions";
import { getAppContext, type AppContext } from "./context";

/**
 * Guard for tenant pages. Pages are views, so read-only subscriptions still pass; writes are
 * blocked in the actions. Wrong role -> 404 (don't reveal the page); module not in the
 * subscription -> billing page with that module highlighted.
 */
export async function requirePage(action: ActionName): Promise<AppContext> {
  const ctx = await getAppContext();
  const denial = checkAction(ctx, action);
  if (denial === "ROLE") notFound();
  if (denial === "MODULE") redirect(`/billing?module=${ACTIONS[action].module}`);
  return ctx;
}
