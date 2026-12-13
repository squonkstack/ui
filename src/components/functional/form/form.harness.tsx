import React from "react";
import { z } from "zod";
import { useAppForm } from "./form";

export const registrationSchema = z.object({
  memberName: z.string().trim().min(1, "Enter your full name"),
  email: z.email("Enter an email address in the right format, like name@example.co.nz"),
  accounts: z.array(z.string()).min(1, "Choose at least one account to set up"),
  frequency: z.string().min(1, "Choose how often you will pay your dues"),
  chapter: z.string().min(1, "Choose your chapter"),
  notes: z.string().max(200, "Notes must be 200 characters or fewer"),
  declaration: z.literal(true, { error: "Confirm the information is correct" }),
});

export type Registration = z.infer<typeof registrationSchema>;

const chapters = ["Auckland", "Waikato", "Bay of Plenty", "Wellington", "Canterbury", "Otago", "Southland"].map((label) => ({
  value: label.toLowerCase().replace(/\s+/g, "-"),
  label,
}));

/**
 * A membership application form: schema validation, a server-side check that
 * "taken@example.co.nz" already belongs to a member, and a success message.
 */
export function RegistrationForm({ onSubmitted }: { onSubmitted?: (value: Registration) => void }) {
  const [done, setDone] = React.useState<string>();
  const form = useAppForm({
    defaultValues: {
      memberName: "",
      email: "",
      accounts: [] as string[],
      frequency: "",
      chapter: "",
      notes: "",
      declaration: false,
    } as unknown as Registration,
    validators: {
      onChange: registrationSchema,
      onSubmitAsync: async ({ value }) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return value.email === "taken@example.co.nz"
          ? { fields: { email: "This email address is already belongs to a member. Sign in instead." } }
          : undefined;
      },
    },
    onSubmit: async ({ value }) => {
      setDone(`Welcome to the Society, ${value.memberName}. Accounts: ${value.accounts.join(", ")}.`);
      onSubmitted?.(value);
    },
  });

  return (
    <form.AppForm>
      <form.Form aria-label="Join the Society" style={{ maxWidth: 480 }}>
        <form.ErrorSummary />
        <form.AppField name="memberName">{(field) => <field.TextField label="Full name" autoComplete="name" />}</form.AppField>
        <form.AppField name="email">{(field) => <field.TextField label="Email" type="email" autoComplete="email" helperText="We'll send your confirmation here." />}</form.AppField>
        <form.AppField name="accounts">
          {(field) => (
            <field.CheckboxGroup
              legend="Which accounts are you registering for?"
              options={[
                { value: "dues", label: "Annual dues" },
                { value: "levy", label: "Swamp Fund levy" },
                { value: "kit", label: "Night-watch kit hire" },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="frequency">
          {(field) => (
            <field.RadioGroup
              legend="How often will you pay your dues?"
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "two-monthly", label: "Every two months" },
                { value: "six-monthly", label: "Every six months" },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="chapter">{(field) => <field.Select searchable label="Chapter" placeholder="Start typing a chapter" options={chapters} />}</form.AppField>
        <form.AppField name="notes">{(field) => <field.Textarea label="Notes (optional)" maxLength={200} showCount rows={3} />}</form.AppField>
        <form.AppField name="declaration">{(field) => <field.Checkbox label="The information I've given is correct" />}</form.AppField>
        <div>
          <form.SubmitButton pendingLabel="Checking…">Join</form.SubmitButton>
        </div>
        {done ? <p role="status">{done}</p> : null}
      </form.Form>
    </form.AppForm>
  );
}

export const sightingSchema = z.object({
  sightedOn: z.iso.date({ error: "Enter the date of the sighting" }),
  squonks: z.number({ error: "Enter how many squonks you saw" }).int().min(1, "Enter at least 1"),
  confidence: z.number().min(0.5, "Only report sightings you're at least 50% sure of"),
  stay: z.object({ start: z.iso.date(), end: z.iso.date() }, { error: "Choose the nights you stayed" }),
  evidence: z.array(z.instanceof(File)).min(1, "Add a photo or recording"),
});

/** A sighting report that binds the number, slider, date and file fields. */
export function SightingForm() {
  const [done, setDone] = React.useState<string>();
  const form = useAppForm({
    defaultValues: {
      sightedOn: null as string | null,
      squonks: null as number | null,
      confidence: 0.3,
      stay: null as { start: string; end: string } | null,
      evidence: [] as File[],
    },
    validators: { onChange: sightingSchema },
    onSubmit: ({ value }) => {
      setDone(`${value.sightedOn}; ${value.squonks}; ${value.confidence}; ${value.stay?.start}/${value.stay?.end}; ${value.evidence.map((f) => f.name).join(",")}`);
    },
  });

  return (
    <form.AppForm>
      <form.Form aria-label="Report a sighting" style={{ maxWidth: 480 }}>
        <form.ErrorSummary />
        <form.AppField name="sightedOn">{(field) => <field.DatePicker label="Date of the sighting" locale="en-NZ" />}</form.AppField>
        <form.AppField name="squonks">{(field) => <field.NumberField label="Squonks seen" locale="en-NZ" minValue={0} />}</form.AppField>
        <form.AppField name="confidence">{(field) => <field.Slider label="Confidence" locale="en-NZ" formatOptions={{ style: "percent" }} maxValue={1} step={0.1} />}</form.AppField>
        <form.AppField name="stay">{(field) => <field.DateRangePicker label="Nights at the hide" locale="en-NZ" />}</form.AppField>
        <form.AppField name="evidence">{(field) => <field.FileDropZone label="Evidence" accept={["image/*", "audio/*"]} />}</form.AppField>
        <div>
          <form.SubmitButton>Report</form.SubmitButton>
        </div>
        {done ? <p role="status">{done}</p> : null}
      </form.Form>
    </form.AppForm>
  );
}
