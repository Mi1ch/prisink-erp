"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { applyFieldErrors, SelectField, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { updateBusinessAction } from "@/modules/tenancy/actions";
import { INDUSTRIES, updateBusinessSchema } from "@/modules/tenancy/schemas";

type Values = z.input<typeof updateBusinessSchema>;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function BusinessProfileForm({
  defaults,
  fixed,
  canEdit,
}: {
  defaults: Values;
  fixed: { taxRegime: string; currency: string; financialYearStartMonth: number };
  canEdit: boolean;
}) {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(updateBusinessSchema), defaultValues: defaults });

  async function onSubmit(values: Values) {
    const result = await updateBusinessAction(values);
    if (!result.ok) {
      applyFieldErrors(form.setError, result.fieldErrors);
      toast.error(result.error);
      return;
    }
    toast.success("Business details saved.");
    form.reset(values);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <fieldset disabled={!canEdit} className="contents">
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <TextField control={form.control} name="name" label="Business name" />
              <TextField control={form.control} name="tradingName" label="Trading name" />
              <TextField control={form.control} name="phone" label="Phone" type="tel" inputMode="tel" />
              <TextField control={form.control} name="email" label="Email" type="email" inputMode="email" />
              <div className="sm:col-span-2">
                <TextField control={form.control} name="address" label="Address" />
              </div>
              <TextField control={form.control} name="tpin" label="TPIN" inputMode="numeric" maxLength={10} />
              <SelectField control={form.control} name="industry" label="Type of business" options={INDUSTRIES.map((i) => ({ value: i, label: i }))} />
              <div className="sm:col-span-2">
                <SelectField
                  control={form.control}
                  name="priceEntryMode"
                  label="Selling prices"
                  options={[
                    { value: "TAX_INCLUSIVE", label: "include tax" },
                    { value: "TAX_EXCLUSIVE", label: "exclude tax (added at checkout)" },
                  ]}
                />
              </div>
            </FieldGroup>
          </fieldset>
          <dl className="mt-6 grid gap-3 rounded-lg bg-muted p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="font-medium">{fixed.taxRegime}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Currency</dt>
              <dd className="font-medium">{fixed.currency}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Financial year starts</dt>
              <dd className="font-medium">{MONTHS[fixed.financialYearStartMonth - 1]}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Changing the tax regime or financial year affects your accounts, so contact support to change them.</p>
        </CardContent>
        {canEdit && (
          <CardFooter className="justify-end">
            <Button type="submit" size="lg" className="h-10" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
              {form.formState.isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </CardFooter>
        )}
      </Card>
    </form>
  );
}
