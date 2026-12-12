"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3Icon,
  BoxesIcon,
  BuildingIcon,
  CreditCardIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  PackageIcon,
  ReceiptIcon,
  ShoppingCartIcon,
  TruckIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Brand } from "./brand";
import type { NavIcon, NavItem } from "./nav";

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboardIcon,
  pos: ShoppingCartIcon,
  sales: ReceiptIcon,
  customers: UserRoundIcon,
  products: PackageIcon,
  stock: BoxesIcon,
  purchases: TruckIcon,
  expenses: WalletIcon,
  accounting: LandmarkIcon,
  reports: BarChart3Icon,
  business: BuildingIcon,
  users: UsersIcon,
  locations: MapPinIcon,
  billing: CreditCardIcon,
};

function NavList({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton asChild isActive={active} tooltip={item.title} size="lg" className="h-10">
              <Link href={item.href} onClick={() => setOpenMobile(false)}>
                <Icon />
                <span>{item.title}</span>
                {item.soon && (
                  <Badge variant="outline" className="ml-auto text-[10px] font-normal text-muted-foreground">
                    Soon
                  </Badge>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

export function AppSidebar({ main, settings }: { main: NavItem[]; settings: NavItem[] }) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-3">
        <Link href="/dashboard" className="overflow-hidden">
          <Brand />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <NavList items={main} />
          </SidebarGroupContent>
        </SidebarGroup>
        {settings.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Settings</SidebarGroupLabel>
            <SidebarGroupContent>
              <NavList items={settings} />
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
