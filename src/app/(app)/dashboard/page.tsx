import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePage } from "@/lib/auth/page";
import { withTenant } from "@/lib/db/tenant";
import { formatZmw } from "@/lib/money";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const ctx = await requirePage("dashboard.view");
  const scope = { businessId: ctx.business.id, userId: ctx.user.id };

  const stats = await withTenant(scope, async (tx) => {
    const [members, invites, locations, products] = await Promise.all([
      tx.membership.count({ where: { businessId: scope.businessId, status: "ACTIVE" } }),
      tx.invitation.count({ where: { businessId: scope.businessId, status: { in: ["PENDING", "ACCEPTED"] } } }),
      tx.location.count({ where: { businessId: scope.businessId, active: true } }),
      tx.product.count({ where: { businessId: scope.businessId } }),
    ]);
    return { members, invites, locations, products };
  });

  const isOwner = can(ctx, "business.update");
  const checklist = [
    { done: true, label: "Register your business", href: "/settings/business" },
    { done: Boolean(ctx.business.logoKey), label: "Add your logo", href: "/settings/business" },
    { done: stats.members > 1 || stats.invites > 0, label: "Invite your staff", href: "/settings/users" },
    { done: stats.products > 0, label: "Add your products (available in Phase 2)", href: "/products" },
  ];

  const kpis = [
    { label: "Today's sales", value: formatZmw(0n) },
    { label: "This month", value: formatZmw(0n) },
    { label: "Cash position", value: formatZmw(0n) },
    { label: "Low-stock items", value: "0" },
  ];

  return (
    <>
      <PageHeader title={`Hello, ${ctx.user.name.split(" ")[0]}`} description={ctx.business.tradingName ?? ctx.business.name} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="gap-1 py-4">
            <CardHeader className="px-4">
              <CardDescription>{k.label}</CardDescription>
            </CardHeader>
            <CardContent className="px-4">
              <p className="text-xl font-semibold tabular-nums sm:text-2xl">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Sales and stock figures fill in once Quick Sale and Products are built (Phases 2–3).</p>

      {isOwner && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Get set up</CardTitle>
            <CardDescription>
              {stats.locations} location{stats.locations === 1 ? "" : "s"} · {stats.members} user{stats.members === 1 ? "" : "s"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y">
              {checklist.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="flex items-center gap-3 py-3 text-sm hover:text-primary">
                    {item.done ? (
                      <CheckCircle2Icon className="size-5 text-primary" aria-label="Done" />
                    ) : (
                      <CircleIcon className="size-5 text-muted-foreground" aria-label="To do" />
                    )}
                    <span className={item.done ? "text-muted-foreground line-through" : ""}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}
