import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", ".pgdata/**", ".storage/**", "playwright-report/**", "src/components/ui/**"],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // Tenant data must go through withTenant(); the privileged client is for platform code only.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/db/platform",
              message: "platformDb bypasses tenant isolation. Use withTenant() unless this is platform/onboarding code.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/lib/db/**",
      "src/lib/auth/**",
      "src/lib/modules/**",
      "src/lib/jobs/**",
      "src/modules/tenancy/registration.ts",
      "src/modules/tenancy/invitations.ts",
      "src/modules/billing/**",
      "src/modules/platform-admin/**",
      "src/worker.ts",
      "prisma/**",
      "scripts/**",
      "tests/**",
    ],
    rules: { "no-restricted-imports": "off" },
  },
];

export default config;
