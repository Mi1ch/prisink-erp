"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { saveLocationAction } from "@/modules/tenancy/actions";

interface Location {
  id: string;
  name: string;
  address: string | null;
  isDefault: boolean;
  active: boolean;
}

export function LocationsManager({ locations, canManage }: { locations: Location[]; canManage: boolean }) {
  const [editing, setEditing] = useState<Location | "new" | null>(null);
  const router = useRouter();

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <div>
          <Button size="lg" className="h-10" onClick={() => setEditing("new")}>
            <PlusIcon data-icon="inline-start" />
            Add location
          </Button>
        </div>
      )}
      <Card>
        <CardContent>
          <ul className="flex flex-col divide-y">
            {locations.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  disabled={!canManage}
                  onClick={() => setEditing(l)}
                  className="flex w-full items-center gap-3 py-3 text-left enabled:hover:text-primary disabled:cursor-default"
                >
                  <MapPinIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{l.name}</span>
                    {l.address && <span className="block truncate text-sm text-muted-foreground">{l.address}</span>}
                  </span>
                  {l.isDefault && <Badge variant="secondary">Main</Badge>}
                  {!l.active && <Badge variant="outline">Inactive</Badge>}
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {editing && (
        <LocationDialog
          key={editing === "new" ? "new" : editing.id}
          location={editing === "new" ? null : editing}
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

function LocationDialog({ location, onClose, onSaved }: { location: Location | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(location?.name ?? "");
  const [address, setAddress] = useState(location?.address ?? "");
  const [active, setActive] = useState(location?.active ?? true);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const result = await saveLocationAction({ id: location?.id, name, address, active });
    setBusy(false);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      return;
    }
    toast.success("Location saved.");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{location ? "Edit location" : "Add location"}</DialogTitle>
        </DialogHeader>
        <FieldGroup>
          <Field data-invalid={Boolean(errors.name)}>
            <FieldLabel htmlFor="loc-name">Name</FieldLabel>
            <Input id="loc-name" className="h-10" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Back store" autoFocus />
            {errors.name && <FieldError>{errors.name[0]}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="loc-address">Address (optional)</FieldLabel>
            <Input id="loc-address" className="h-10" value={address} onChange={(e) => setAddress(e.target.value)} />
          </Field>
          {location && !location.isDefault && (
            <Field orientation="horizontal">
              <Checkbox id="loc-active" checked={active} onCheckedChange={(v) => setActive(v === true)} />
              <FieldLabel htmlFor="loc-active" className="font-normal">
                Active
              </FieldLabel>
            </Field>
          )}
        </FieldGroup>
        <DialogFooter>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" onClick={save} disabled={busy || name.trim().length < 2}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
