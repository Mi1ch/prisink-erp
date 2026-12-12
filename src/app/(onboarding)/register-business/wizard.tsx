"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, ImageIcon } from "lucide-react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { applyFieldErrors, SelectField, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { registerBusinessAction, uploadLogoAction } from "@/modules/tenancy/actions";
import { INDUSTRIES, registerBusinessSchema } from "@/modules/tenancy/schemas";

type Values = z.input<typeof registerBusinessSchema>;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const STEPS: { title: string; description: string; fields: FieldPath<Values>[] }[] = [
  { title: "Your business", description: "What's the business called and what does it do?", fields: ["name", "tradingName", "industry"] },
  { title: "Contact details", description: "These appear on your receipts and invoices.", fields: ["phone", "email", "address", "tpin"] },
  { title: "Tax and pricing", description: "We'll set up tax rates and accounts to match.", fields: ["taxRegime", "priceEntryMode", "financialYearStartMonth"] },
  { title: "Logo", description: "Optional. Shown on receipts, invoices and in the app.", fields: [] },
];

const TAX_OPTIONS = [
  { value: "VAT", label: "VAT registered", hint: "Charge VAT (16% standard) and claim input VAT." },
  { value: "TURNOVER_TAX", label: "Turnover Tax", hint: "Not VAT registered; pay Turnover Tax on sales." },
  { value: "NONE", label: "Neither", hint: "No tax is calculated on sales." },
] as const;

export function RegisterBusinessWizard({ firstName, isFirstBusiness }: { firstName: string; isFirstBusiness: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [logo, setLogo] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const form = useForm<Values>({
    resolver: zodResolver(registerBusinessSchema),
    mode: "onTouched",
    defaultValues: {
      businessId: crypto.randomUUID(),
      name: "",
      tradingName: "",
      tpin: "",
      phone: "",
      email: "",
      address: "",
      industry: "Retail shop",
      taxRegime: "VAT",
      priceEntryMode: "TAX_INCLUSIVE",
      financialYearStartMonth: 1,
    },
  });
  const current = STEPS[step]!;
  const isLast = step === STEPS.length - 1;

  async function next() {
    const ok = current.fields.length === 0 || (await form.trigger(current.fields));
    if (ok) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit(values: Values) {
    setFormError(null);
    const result = await registerBusinessAction(values);
    if (!result.ok) {
      applyFieldErrors(form.setError, result.fieldErrors);
      const firstBad = STEPS.findIndex((s) => s.fields.some((f) => result.fieldErrors?.[f]));
      if (firstBad >= 0) setStep(firstBad);
      setFormError(result.error);
      return;
    }
    if (logo) {
      const data = new FormData();
      data.set("logo", logo);
      const upload = await uploadLogoAction(data);
      if (!upload.ok) toast.warning(`Business created, but the logo wasn't saved: ${upload.error} You can add it in Settings.`);
    }
    toast.success("Your business is ready. Your 14-day trial has started.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <Card>
        <CardHeader className="gap-3">
          <p className="text-sm text-muted-foreground">
            {isFirstBusiness ? `Welcome, ${firstName}! ` : ""}Step {step + 1} of {STEPS.length}
          </p>
          <Progress value={((step + 1) / STEPS.length) * 100} aria-label="Progress" />
          <CardTitle className="text-xl">{current.title}</CardTitle>
          <CardDescription>{current.description}</CardDescription>
        </CardHeader>

        <CardContent>
          {step === 0 && (
            <FieldGroup>
              <TextField control={form.control} name="name" label="Business name" placeholder="e.g. Mwila General Dealers Ltd" autoFocus />
              <TextField control={form.control} name="tradingName" label="Trading name (optional)" description="If customers know you by a different name." />
              <SelectField control={form.control} name="industry" label="Type of business" options={INDUSTRIES.map((i) => ({ value: i, label: i }))} />
            </FieldGroup>
          )}

          {step === 1 && (
            <FieldGroup>
              <TextField control={form.control} name="phone" label="Phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0977 123456" />
              <TextField control={form.control} name="email" label="Business email (optional)" type="email" inputMode="email" />
              <TextField control={form.control} name="address" label="Address" placeholder="Plot 12, Cairo Road, Lusaka" />
              <TextField control={form.control} name="tpin" label="TPIN (optional)" inputMode="numeric" maxLength={10} description="Your 10-digit ZRA taxpayer number." />
            </FieldGroup>
          )}

          {step === 2 && (
            <FieldGroup>
              <Controller
                control={form.control}
                name="taxRegime"
                render={({ field }) => (
                  <FieldSet>
                    <FieldLegend variant="label">How is the business taxed?</FieldLegend>
                    <RadioGroup value={field.value} onValueChange={field.onChange}>
                      {TAX_OPTIONS.map((o) => (
                        <FieldLabel key={o.value} htmlFor={`tax-${o.value}`}>
                          <Field orientation="horizontal">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium">{o.label}</span>
                              <FieldDescription>{o.hint}</FieldDescription>
                            </div>
                            <RadioGroupItem value={o.value} id={`tax-${o.value}`} className="ml-auto" />
                          </Field>
                        </FieldLabel>
                      ))}
                    </RadioGroup>
                  </FieldSet>
                )}
              />
              <SelectField
                control={form.control}
                name="priceEntryMode"
                label="Your selling prices…"
                options={[
                  { value: "TAX_INCLUSIVE", label: "already include tax (most shops)" },
                  { value: "TAX_EXCLUSIVE", label: "exclude tax (tax is added at checkout)" },
                ]}
              />
              <SelectField
                control={form.control}
                name="financialYearStartMonth"
                label="Financial year starts in"
                description="Most businesses use January."
                options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))}
              />
              <p className="text-sm text-muted-foreground">Currency: Zambian Kwacha (ZMW).</p>
            </FieldGroup>
          )}

          {step === 3 && (
            <div className="flex flex-col items-start gap-4">
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local preview
                  <img src={URL.createObjectURL(logo)} alt="Logo preview" className="size-full object-contain" />
                ) : (
                  <ImageIcon className="size-8 text-muted-foreground" aria-hidden />
                )}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f && f.size > 2 * 1024 * 1024) {
                    toast.error("The logo must be smaller than 2 MB.");
                    return;
                  }
                  setLogo(f);
                }}
              />
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="lg" onClick={() => fileInput.current?.click()}>
                  {logo ? "Choose a different image" : "Choose image"}
                </Button>
                {logo && (
                  <Button type="button" variant="ghost" size="lg" onClick={() => setLogo(null)}>
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-sm text-muted-foreground">PNG, JPG or WebP, up to 2 MB. You can skip this and add it later.</p>
            </div>
          )}

          {formError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {formError}
            </p>
          )}
        </CardContent>

        <CardFooter className="flex justify-between gap-2">
          <Button type="button" variant="ghost" size="lg" className="h-10" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            Back
          </Button>
          {/* Distinct keys: otherwise React turns the clicked "Continue" button into the submit
              button mid-click and the form submits on the step before the last. */}
          {isLast ? (
            <Button key="submit" type="submit" size="lg" className="h-10" disabled={form.formState.isSubmitting}>
              <CheckIcon data-icon="inline-start" />
              {form.formState.isSubmitting ? "Setting up…" : "Create business"}
            </Button>
          ) : (
            <Button key="next" type="button" size="lg" className="h-10" onClick={next}>
              Continue
            </Button>
          )}
        </CardFooter>
      </Card>
    </form>
  );
}
