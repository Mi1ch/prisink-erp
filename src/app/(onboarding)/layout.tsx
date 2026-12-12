import { Brand } from "@/components/layout/brand";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { requireSessionUser } from "@/lib/auth/context";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  await requireSessionUser();
  return (
    <div className="flex min-h-dvh flex-col bg-muted/50">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <Brand />
        <SignOutButton />
      </header>
      <main className="flex flex-1 justify-center px-4 pb-12 pt-2 sm:pt-6">
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}
