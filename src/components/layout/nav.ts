import { checkAction, type ActionName, type AuthzSubject } from "@/lib/permissions";

export type NavIcon =
  | "dashboard"
  | "pos"
  | "sales"
  | "customers"
  | "products"
  | "stock"
  | "purchases"
  | "expenses"
  | "accounting"
  | "reports"
  | "business"
  | "users"
  | "locations"
  | "billing";

export interface NavItem {
  title: string;
  href: string;
  icon: NavIcon;
  /** Build phase that delivers the page; shown as "Soon" until then. */
  soon?: boolean;
}

interface NavDef extends NavItem {
  action: ActionName;
}

const MAIN: NavDef[] = [
  { title: "Dashboard", href: "/dashboard", icon: "dashboard", action: "dashboard.view" },
  { title: "Quick Sale", href: "/pos", icon: "pos", action: "sales.sell", soon: true },
  { title: "Sales", href: "/sales", icon: "sales", action: "sales.view", soon: true },
  { title: "Customers", href: "/customers", icon: "customers", action: "customers.view", soon: true },
  { title: "Products", href: "/products", icon: "products", action: "products.view", soon: true },
  { title: "Stock", href: "/inventory", icon: "stock", action: "stock.view", soon: true },
  { title: "Purchases", href: "/purchases", icon: "purchases", action: "purchases.view", soon: true },
  { title: "Expenses", href: "/expenses", icon: "expenses", action: "expenses.view", soon: true },
  { title: "Accounting", href: "/accounting", icon: "accounting", action: "accounting.view", soon: true },
  { title: "Reports", href: "/reports", icon: "reports", action: "reports.view", soon: true },
];

const SETTINGS: NavDef[] = [
  { title: "Business", href: "/settings/business", icon: "business", action: "business.view" },
  { title: "Users", href: "/settings/users", icon: "users", action: "users.view" },
  { title: "Locations", href: "/settings/locations", icon: "locations", action: "business.view" },
  { title: "Billing", href: "/billing", icon: "billing", action: "billing.manage", soon: true },
];

/** Navigation filtered to what this user's role and subscription allow (read-only still shows pages). */
export function buildNav(subject: AuthzSubject): { main: NavItem[]; settings: NavItem[] } {
  const visible = (d: NavDef) => {
    const denial = checkAction({ ...subject, writable: true }, d.action);
    return denial === null;
  };
  const strip = ({ title, href, icon, soon }: NavDef): NavItem => ({ title, href, icon, soon });
  return { main: MAIN.filter(visible).map(strip), settings: SETTINGS.filter(visible).map(strip) };
}
