"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";

interface Props {
  locations: { id: string; name: string }[];
  allLocations: boolean;
  locationIds: string[];
  onChange: (value: { allLocations: boolean; locationIds: string[] }) => void;
  error?: string;
}

/** "All locations" or a chosen subset (spec §3: location-scoped users). */
export function LocationScopeFields({ locations, allLocations, locationIds, onChange, error }: Props) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Locations</FieldLegend>
      <Field orientation="horizontal">
        <Checkbox
          id="all-locations"
          checked={allLocations}
          onCheckedChange={(v) => onChange({ allLocations: v === true, locationIds })}
        />
        <FieldLabel htmlFor="all-locations" className="font-normal">
          All locations
        </FieldLabel>
      </Field>
      {!allLocations && (
        <div className="flex flex-col gap-2 pl-6">
          {locations.map((l) => (
            <Field key={l.id} orientation="horizontal">
              <Checkbox
                id={`loc-${l.id}`}
                checked={locationIds.includes(l.id)}
                onCheckedChange={(v) =>
                  onChange({
                    allLocations,
                    locationIds: v === true ? [...locationIds, l.id] : locationIds.filter((id) => id !== l.id),
                  })
                }
              />
              <FieldLabel htmlFor={`loc-${l.id}`} className="font-normal">
                {l.name}
              </FieldLabel>
            </Field>
          ))}
          <FieldDescription>Owners and accountants normally see all locations.</FieldDescription>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </FieldSet>
  );
}
