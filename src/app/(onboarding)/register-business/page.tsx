import type { Metadata } from "next";
import { listMemberships, requireSessionUser } from "@/lib/auth/context";
import { RegisterBusinessWizard } from "./wizard";

export const metadata: Metadata = { title: "Register your business" };

export default async function RegisterBusinessPage() {
  const user = await requireSessionUser();
  const memberships = await listMemberships(user.id);
  return <RegisterBusinessWizard firstName={user.name.split(" ")[0] ?? user.name} isFirstBusiness={memberships.length === 0} />;
}
