import { AppSidebar } from "@/components/layout/app-sidebar";
import { BusinessSwitcher } from "@/components/layout/business-switcher";
import { buildNav } from "@/components/layout/nav";
import { SubscriptionBanner } from "@/components/layout/subscription-banner";
import { UserMenu } from "@/components/layout/user-menu";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getAppContext } from "@/lib/auth/context";
import { can, ROLE_LABELS } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAppContext();
  const nav = buildNav(ctx);

  return (
    <SidebarProvider>
      <AppSidebar main={nav.main} settings={nav.settings} />
      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-2 backdrop-blur sm:px-4">
          <SidebarTrigger className="size-10" />
          <BusinessSwitcher activeId={ctx.business.id} memberships={ctx.memberships} />
          <div className="ml-auto">
            <UserMenu name={ctx.user.name} email={ctx.user.email} roleLabel={ROLE_LABELS[ctx.role]} />
          </div>
        </header>
        <SubscriptionBanner access={ctx.access} canManageBilling={can(ctx, "billing.manage")} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
