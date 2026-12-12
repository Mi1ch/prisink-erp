import { hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { appUrl } from "@/lib/app-url";
import { appDb } from "@/lib/db/client";
import { getEmailSender } from "@/lib/email";
import { resetPasswordMessage, verifyEmailMessage } from "@/lib/email/templates";

// OWASP-recommended argon2id parameters.
const ARGON2 = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export const auth = betterAuth({
  appName: process.env.APP_NAME ?? "Prisink ERP",
  baseURL: process.env.BETTER_AUTH_URL ?? appUrl(),
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(appDb, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: false,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    password: {
      hash: (password) => hash(password, ARGON2),
      verify: ({ hash: hashed, password }) => verify(hashed, password),
    },
    sendResetPassword: async ({ user, url }) => {
      await getEmailSender().send(resetPasswordMessage(user.email, user.name, url));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await getEmailSender().send(verifyEmailMessage(user.email, user.name, url));
    },
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    // No cookie cache: sessions are checked against the database on every request, so
    // removing a user or switching business takes effect immediately.
    additionalFields: {
      activeBusinessId: { type: "string", required: false, input: false },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
