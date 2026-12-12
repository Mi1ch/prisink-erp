"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MailIcon, MoreHorizontalIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ActionResult } from "@/lib/actions";
import {
  deactivateMemberAction,
  inviteMemberAction,
  reactivateMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
  updateMemberAction,
} from "@/modules/tenancy/actions";
import { LocationScopeFields } from "./location-scope";

type Role = "OWNER" | "MANAGER" | "CASHIER" | "ACCOUNTANT";

const ROLES: { value: Role; label: string; hint: string }[] = [
  { value: "CASHIER", label: "Cashier", hint: "Sells, takes payments, opens and closes their till." },
  { value: "MANAGER", label: "Manager", hint: "Runs the shop: stock, purchases, returns, voids. No settings or billing." },
  { value: "ACCOUNTANT", label: "Accountant", hint: "Views everything; journals, reconciliation and reports." },
  { value: "OWNER", label: "Owner", hint: "Full access, including users, settings and billing." },
];
const roleLabel = (r: Role) => ROLES.find((x) => x.value === r)?.label ?? r;

interface Member {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "DEACTIVATED";
  allLocations: boolean;
  locationIds: string[];
}

interface Invitation {
  id: string;
  email: string;
  role: Role;
  expiresAt: string;
}

interface Props {
  currentUserId: string;
  canManage: boolean;
  members: Member[];
  invitations: Invitation[];
  locations: { id: string; name: string }[];
}

type Editing = { mode: "invite" } | { mode: "edit"; member: Member } | null;

export function UsersManager({ currentUserId, canManage, members, invitations, locations }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [pending, startTransition] = useTransition();
  const locationName = (id: string) => locations.find((l) => l.id === id)?.name ?? "—";

  function run(action: () => Promise<ActionResult<unknown>>, success: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) toast.error(result.error);
      else {
        toast.success(success);
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <div>
          <Button size="lg" className="h-10" onClick={() => setEditing({ mode: "invite" })}>
            <UserPlusIcon data-icon="inline-start" />
            Invite someone
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.name}
                    {m.userId === currentUserId && <span className="font-normal text-muted-foreground"> (you)</span>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{m.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.allLocations ? "All locations" : m.locationIds.map(locationName).join(", ")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant="secondary">{roleLabel(m.role)}</Badge>
                  {m.status === "DEACTIVATED" && <Badge variant="outline">Removed</Badge>}
                </div>
                {canManage && m.userId !== currentUserId && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-lg" aria-label={`Actions for ${m.name}`} disabled={pending}>
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {m.status === "ACTIVE" ? (
                        <>
                          <DropdownMenuItem onSelect={() => setEditing({ mode: "edit", member: m })}>Change role or locations</DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => run(() => deactivateMemberAction({ id: m.id }), `${m.name} has been removed and signed out.`)}
                          >
                            Remove access
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <DropdownMenuItem onSelect={() => run(() => reactivateMemberAction({ id: m.id }), `${m.name} has access again.`)}>
                          Restore access
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y">
              {invitations.map((inv) => (
                <li key={inv.id} className="flex items-center gap-3 py-3">
                  <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{inv.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {roleLabel(inv.role)} · expires {new Date(inv.expiresAt).toLocaleDateString("en-ZM", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  {canManage && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-lg" aria-label={`Actions for invitation to ${inv.email}`} disabled={pending}>
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => run(() => resendInvitationAction({ id: inv.id }), "Invitation sent again.")}>
                          Resend
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => run(() => revokeInvitationAction({ id: inv.id }), "Invitation cancelled.")}
                        >
                          Cancel invitation
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {editing && (
        <MemberDialog
          key={editing.mode === "edit" ? editing.member.id : "invite"}
          editing={editing}
          locations={locations}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function MemberDialog({
  editing,
  locations,
  onClose,
  onSaved,
}: {
  editing: NonNullable<Editing>;
  locations: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const member = editing.mode === "edit" ? editing.member : null;
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(member?.role ?? "CASHIER");
  const [scope, setScope] = useState({ allLocations: member?.allLocations ?? true, locationIds: member?.locationIds ?? [] });
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setErrors({});
    const result = member
      ? await updateMemberAction({ membershipId: member.id, role, ...scope })
      : await inviteMemberAction({ email, role, ...scope });
    setBusy(false);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      return;
    }
    toast.success(member ? "Changes saved." : `Invitation sent to ${email}.`);
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.name}` : "Invite someone"}</DialogTitle>
          <DialogDescription>
            {member ? member.email : "They'll get an email with a link to join. The link works for 7 days."}
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          {!member && (
            <Field data-invalid={Boolean(errors.email)}>
              <FieldLabel htmlFor="invite-email">Email</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                inputMode="email"
                className="h-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(errors.email)}
                autoFocus
              />
              {errors.email && <FieldError>{errors.email[0]}</FieldError>}
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="member-role">Role</FieldLabel>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger id="member-role" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{ROLES.find((r) => r.value === role)?.hint}</p>
          </Field>
          <LocationScopeFields
            locations={locations}
            allLocations={scope.allLocations}
            locationIds={scope.locationIds}
            onChange={setScope}
            error={errors.locationIds?.[0]}
          />
        </FieldGroup>
        <DialogFooter>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" onClick={save} disabled={busy || (!member && !email)}>
            {busy ? "Saving…" : member ? "Save" : "Send invitation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
