"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { switchBusinessAction } from "@/modules/tenancy/actions";

interface Props {
  activeId: string;
  memberships: { businessId: string; businessName: string; role: string }[];
}

export function BusinessSwitcher({ activeId, memberships }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const active = memberships.find((m) => m.businessId === activeId);

  function switchTo(businessId: string) {
    if (businessId === activeId) return;
    startTransition(async () => {
      const result = await switchBusinessAction(businessId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="lg" className="h-10 max-w-[60vw] justify-between gap-2 px-2 sm:max-w-xs" disabled={pending}>
          <span className="truncate font-medium">{active?.businessName ?? "Choose business"}</span>
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Your businesses</DropdownMenuLabel>
        {memberships.map((m) => (
          <DropdownMenuItem key={m.businessId} onSelect={() => switchTo(m.businessId)} className="py-2">
            <span className="flex-1 truncate">{m.businessName}</span>
            {m.businessId === activeId && <CheckIcon className="text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="py-2">
          <Link href="/register-business">
            <PlusIcon />
            Add another business
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
