import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getAppContext, type AppContext } from "@/lib/auth/context";
import { withTenant, type Tx } from "@/lib/db/tenant";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { authorize, type ActionName } from "@/lib/permissions";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string; fieldErrors?: Record<string, string[] | undefined> };

export function toActionError(err: unknown): ActionResult<never> {
  unstable_rethrow(err); // let Next.js redirects/notFound through
  if (err instanceof AppError) {
    return { ok: false, error: err.message, code: err.code, fieldErrors: err.fieldErrors };
  }
  logger.error({ err }, "unhandled action error");
  return { ok: false, error: "Something went wrong. Please try again." };
}

export function validationFailure(error: z.ZodError): ActionResult<never> {
  return {
    ok: false,
    error: "Please check the highlighted fields.",
    code: "VALIDATION",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  };
}

/**
 * Builds a server action for tenant work: validate input with Zod -> load context ->
 * check role/module/read-only -> run the handler in a tenant transaction (RLS) ->
 * return a typed result with user-safe errors. Business logic lives in module services;
 * handlers should only translate input and call them.
 */
export function tenantAction<S extends z.ZodType, T>(
  opts: { schema: S; action: ActionName },
  handler: (input: z.output<S>, ctx: AppContext, tx: Tx) => Promise<T>,
): (input: z.input<S>) => Promise<ActionResult<T>> {
  return async (raw) => {
    try {
      const ctx = await getAppContext();
      authorize(ctx, opts.action);
      const parsed = opts.schema.safeParse(raw);
      if (!parsed.success) return validationFailure(parsed.error);
      const data = await withTenant({ businessId: ctx.business.id, userId: ctx.user.id }, (tx) =>
        handler(parsed.data, ctx, tx),
      );
      return { ok: true, data };
    } catch (err) {
      return toActionError(err);
    }
  };
}
