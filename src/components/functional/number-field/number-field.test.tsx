import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { Card } from "../../layout/card/card";
import { NumberFieldHarness } from "./number-field.harness";
import { NumberField } from "./number-field";

for (const mode of ["light", "dark"] as const) {
  test(`Renders the NumberField (${mode} mode)`, async ({ mount, page }) => {
    await mount(
      <SquonkThemeProvider mode={mode}>
        <Card>
          <div style={{ display: "grid", gap: 16, padding: 16, width: 320 }}>
            <NumberField label="Squonks seen" locale="en-NZ" defaultValue={3} minValue={0} helperText="Count each squonk once." />
            <NumberField label="Canopy cover" locale="en-NZ" formatOptions={{ style: "percent" }} defaultValue={0.35} />
            <NumberField label="Party size" locale="en-NZ" defaultValue={0} error="At least one person must go" />
            <NumberField label="Year you joined" locale="en-NZ" hideStepper formatOptions={{ useGrouping: false }} defaultValue={2019} />
            <NumberField label="Tickets" locale="en-NZ" defaultValue={2} disabled />
          </div>
        </Card>
      </SquonkThemeProvider>
    );
    await expect(page).toHaveScreenshot(`number-field-${mode}.png`);
  });
}

test("Typing a number reports it on blur, and emptying reports null", async ({ mount }) => {
  const component = await mount(<NumberFieldHarness locale="en-NZ" />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.fill("1234.5");
  await input.blur();
  await expect(input).toHaveValue("1,234.5");
  await expect(component.getByTestId("value")).toHaveText("1234.5");
  await input.fill("");
  await input.blur();
  await expect(component.getByTestId("value")).toHaveText("null");
});

test("The stepper buttons step the number and stop at min and max", async ({ mount }) => {
  const component = await mount(<NumberFieldHarness locale="en-NZ" defaultValue={1} minValue={0} maxValue={2} />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  const increase = component.getByRole("button", { name: /increase/i });
  const decrease = component.getByRole("button", { name: /decrease/i });
  await increase.click();
  await expect(input).toHaveValue("2");
  await expect(component.getByTestId("value")).toHaveText("2");
  await expect(increase).toBeDisabled();
  await decrease.click();
  await decrease.click();
  await expect(input).toHaveValue("0");
  await expect(decrease).toBeDisabled();
});

test("Keyboard: arrow keys step, and the steppers stay out of the tab order", async ({ mount, page }) => {
  const component = await mount(
    <div>
      <NumberFieldHarness locale="en-NZ" defaultValue={5} step={5} />
      <button type="button">After</button>
    </div>
  );
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.focus();
  await input.press("ArrowUp");
  await expect(input).toHaveValue("10");
  await input.press("ArrowDown");
  await input.press("ArrowDown");
  await expect(input).toHaveValue("0");
  await page.keyboard.press("Tab");
  await expect(component.getByRole("button", { name: "After" })).toBeFocused();
});

test("A step snaps typed numbers on commit", async ({ mount }) => {
  const component = await mount(<NumberFieldHarness locale="en-NZ" step={0.5} />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.fill("2.3");
  await input.press("Enter");
  await expect(input).toHaveValue("2.5");
});

test("Min and max clamp a typed number on commit", async ({ mount }) => {
  const component = await mount(<NumberFieldHarness locale="en-NZ" minValue={1} maxValue={6} />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.fill("0");
  await input.blur();
  await expect(input).toHaveValue("1");
  await input.fill("40");
  await input.blur();
  await expect(input).toHaveValue("6");
});

test("Percent and unit formats show and read their own way", async ({ mount }) => {
  const component = await mount(
    <div>
      <NumberFieldHarness locale="en-NZ" formatOptions={{ style: "percent" }} />
      <NumberField label="Distance" locale="en-NZ" formatOptions={{ style: "unit", unit: "kilometer" }} defaultValue={4.5} />
    </div>
  );
  const percent = component.getByRole("textbox", { name: "Quantity" });
  await percent.fill("15");
  await percent.blur();
  await expect(percent).toHaveValue("15%");
  await expect(component.getByTestId("value")).toHaveText("0.15");
  await expect(component.getByRole("textbox", { name: "Distance" })).toHaveValue("4.5 km");
});

test("Typing in a de-DE field uses the comma as the decimal point", async ({ mount }) => {
  const component = await mount(<NumberFieldHarness locale="de-DE" />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.fill("12,5");
  await input.blur();
  await expect(input).toHaveValue("12,5");
  await expect(component.getByTestId("value")).toHaveText("12.5");
});

test("An error marks the input invalid and is its description", async ({ mount }) => {
  const component = await mount(
    <>
      <NumberField label="Seen" locale="en-NZ" helperText="Adults only" />
      <NumberField label="Party" locale="en-NZ" helperText="Adults only" error="At least one person" />
    </>
  );
  const seen = component.getByRole("textbox", { name: "Seen" });
  await expect(seen).not.toHaveAttribute("aria-invalid", "true");
  await expect(seen).toHaveAccessibleDescription("Adults only");
  const party = component.getByRole("textbox", { name: "Party" });
  await expect(party).toHaveAttribute("aria-invalid", "true");
  await expect(party).toHaveAccessibleDescription("At least one person");
  await expect(component.getByText("At least one person")).toHaveAttribute("aria-live", "polite");
});

test("The label focuses the input, and required, disabled and read-only reach it", async ({ mount }) => {
  const component = await mount(
    <div>
      <NumberField label="Seen" locale="en-NZ" required />
      <NumberField label="Tickets" locale="en-NZ" disabled defaultValue={2} />
      <NumberField label="Balance" locale="en-NZ" readOnly defaultValue={5} />
    </div>
  );
  await component.getByText("Seen").click();
  const seen = component.getByRole("textbox", { name: "Seen" });
  await expect(seen).toBeFocused();
  await expect(seen).toHaveAttribute("aria-required", "true");
  await expect(component.getByRole("textbox", { name: "Tickets" })).toBeDisabled();
  const balance = component.getByRole("textbox", { name: "Balance" });
  await expect(balance).toHaveAttribute("readonly", "");
  await balance.focus();
  await balance.press("ArrowUp");
  await expect(balance).toHaveValue("5");
  // Seen and Tickets have steppers; the read-only Balance has none.
  await expect(component.getByRole("button", { name: /increase/i })).toHaveCount(2);
});

test("hideStepper drops the buttons", async ({ mount }) => {
  const component = await mount(<NumberField label="Year" locale="en-NZ" hideStepper />);
  await expect(component.getByRole("button")).toHaveCount(0);
});

test("A form submits the plain number, or empty", async ({ mount }) => {
  const component = await mount(
    <form>
      <NumberField label="Seen" name="seen" locale="en-NZ" defaultValue={1234.5} />
      <NumberField label="Cover" name="cover" locale="en-NZ" formatOptions={{ style: "percent" }} defaultValue={0.15} />
      <NumberField label="Party" name="party" locale="en-NZ" />
    </form>
  );
  await expect(component.locator('input[name="seen"]')).toHaveValue("1234.5");
  await expect(component.locator('input[name="cover"]')).toHaveValue("0.15");
  await expect(component.locator('input[name="party"]')).toHaveValue("");
});

test("Wheel scrolling over a focused field never changes the number", async ({ mount, page }) => {
  const component = await mount(<NumberFieldHarness locale="en-NZ" defaultValue={50} />);
  const input = component.getByRole("textbox", { name: "Quantity" });
  await input.focus();
  await input.hover();
  await page.mouse.wheel(0, -200);
  await expect(input).toHaveValue("50");
});
