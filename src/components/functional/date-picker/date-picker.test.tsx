import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { Card } from "../../layout/card/card";
import { DatePickerHarness, DateRangePickerHarness, RangeCalendarWithUnavailable } from "./date-picker.harness";
import { Calendar, DatePicker, DateRangePicker } from "./date-picker";

// Pin today, so "today" rings and the month shown are the same in every run.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-10T10:00:00"));
});

for (const mode of ["light", "dark"] as const) {
  test(`Renders the date fields (${mode} mode)`, async ({ mount, page }) => {
    await mount(
      <SquonkThemeProvider mode={mode}>
        <Card>
          <div style={{ display: "grid", gap: 16, padding: 16, width: 360 }}>
            <DatePicker label="Walk date" locale="en-NZ" defaultValue="2026-12-13" helperText="Walks run on weekends." />
            <DatePicker label="Empty date" locale="en-NZ" />
            <DateRangePicker label="Stay" locale="en-NZ" defaultValue={{ start: "2026-12-18", end: "2026-12-22" }} />
            <DatePicker label="Date of the sighting" locale="en-NZ" defaultValue="2027-01-04" error="Enter a date that isn't in the future" />
            <DatePicker label="Joined" locale="en-NZ" defaultValue="2019-03-01" disabled />
          </div>
        </Card>
      </SquonkThemeProvider>
    );
    await expect(page).toHaveScreenshot(`date-picker-${mode}.png`);
  });

  test(`Renders the calendars (${mode} mode)`, async ({ mount, page }) => {
    await mount(
      <SquonkThemeProvider mode={mode}>
        <div style={{ display: "flex", gap: 16, padding: 16, alignItems: "start" }}>
          <Calendar aria-label="Walk date" locale="en-NZ" defaultValue="2026-12-13" minValue="2026-12-05" />
          <RangeCalendarWithUnavailable aria-label="Stay" locale="en-NZ" defaultValue={{ start: "2026-12-18", end: "2026-12-22" }} unavailable={["2026-12-25", "2026-12-26"]} />
        </div>
      </SquonkThemeProvider>
    );
    await expect(page).toHaveScreenshot(`calendar-${mode}.png`);
  });
}

test("Typing a date in the locale's order reports it as YYYY-MM-DD", async ({ mount, page }) => {
  const component = await mount(<DatePickerHarness locale="en-NZ" />);
  const day = component.getByRole("spinbutton", { name: /day/i });
  await day.focus();
  await page.keyboard.type("13122026");
  await expect(component.getByTestId("value")).toHaveText("2026-12-13");
});

test("en-US puts the month first", async ({ mount }) => {
  const component = await mount(<DatePicker label="Walk date" locale="en-US" defaultValue="2026-12-13" />);
  const parts = await component.getByRole("spinbutton").evaluateAll((els) => els.map((el) => el.getAttribute("data-type")));
  expect(parts).toEqual(["month", "day", "year"]);
});

test("The calendar button opens a calendar on the value's month, and picking a day closes it", async ({ mount, page }) => {
  const component = await mount(<DatePickerHarness locale="en-NZ" defaultValue="2026-12-13" />);
  await component.getByRole("button", { name: /calendar/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("December 2026");
  await dialog.getByRole("button", { name: /Friday, 18 December 2026/ }).click();
  await expect(dialog).toBeHidden();
  await expect(component.getByTestId("value")).toHaveText("2026-12-18");
});

test("Keyboard: Alt+ArrowDown opens the calendar, arrows move by day, Enter picks, Escape closes", async ({ mount, page }) => {
  const component = await mount(<DatePickerHarness locale="en-NZ" defaultValue="2026-12-13" />);
  await component.getByRole("spinbutton", { name: /day/i }).focus();
  await page.keyboard.press("Alt+ArrowDown");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /13 December 2026/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(component.getByTestId("value")).toHaveText("2026-12-21");
  await page.keyboard.press("Alt+ArrowDown");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("Min, max and unavailable days can't be picked", async ({ mount, page }) => {
  const component = await mount(
    <DatePickerHarness locale="en-NZ" defaultValue="2026-12-16" minValue="2026-12-10" maxValue="2026-12-20" unavailable={["2026-12-17"]} />
  );
  await component.getByRole("button", { name: /calendar/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /, 9 December 2026/ })).toHaveAttribute("aria-disabled", "true");
  await expect(dialog.getByRole("button", { name: /21 December 2026/ })).toHaveAttribute("aria-disabled", "true");
  await expect(dialog.getByRole("button", { name: /17 December 2026/ })).toHaveAttribute("aria-disabled", "true");
  await expect(dialog.getByRole("button", { name: /18 December 2026/ })).not.toHaveAttribute("aria-disabled", "true");
  await dialog.getByRole("button", { name: /17 December 2026/ }).click({ force: true });
  await expect(component.getByTestId("value")).toHaveText("");
});

test("A range picked on the calendar reports both ends", async ({ mount, page }) => {
  const component = await mount(<DateRangePickerHarness locale="en-NZ" defaultValue={{ start: "2026-12-01", end: "2026-12-02" }} />);
  await component.getByRole("button", { name: /calendar/i }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /18 December 2026/ }).click();
  await dialog.getByRole("button", { name: /22 December 2026/ }).click();
  await expect(dialog).toBeHidden();
  await expect(component.getByTestId("value")).toHaveText("2026-12-18/2026-12-22");
});

test("An error marks the date invalid and is its description", async ({ mount }) => {
  const component = await mount(
    <>
      <DatePicker label="Walk date" locale="en-NZ" helperText="Weekends only" />
      <DatePicker label="Sighting" locale="en-NZ" helperText="Weekends only" error="Enter a date in the past" />
    </>
  );
  const walk = component.getByRole("group", { name: "Walk date" });
  await expect(walk).not.toHaveAttribute("aria-invalid", "true");
  await expect(walk).toHaveAccessibleDescription("Weekends only");
  const sighting = component.getByRole("group", { name: "Sighting" });
  await expect(sighting).toHaveAccessibleDescription("Enter a date in the past");
  await expect(component.getByRole("spinbutton", { name: /day, Sighting/i })).toHaveAttribute("aria-invalid", "true");
  await expect(component.getByText("Enter a date in the past")).toHaveAttribute("aria-live", "polite");
});

test("The label focuses the first part, and required, disabled and read-only reach the parts", async ({ mount }) => {
  const component = await mount(
    <div>
      <DatePicker label="Walk date" locale="en-NZ" required />
      <DatePicker label="Joined" locale="en-NZ" disabled defaultValue="2019-03-01" />
      <DatePicker label="Renewal" locale="en-NZ" readOnly defaultValue="2027-03-01" />
    </div>
  );
  await component.getByText("Walk date").click();
  const day = component.getByRole("spinbutton", { name: /day, Walk date/i });
  await expect(day).toBeFocused();
  await expect(day).toHaveAttribute("aria-required", "true");
  await expect(component.getByRole("spinbutton", { name: /day, Joined/i })).toHaveAttribute("aria-disabled", "true");
  await expect(component.getByRole("spinbutton", { name: /day, Renewal/i })).toHaveAttribute("aria-readonly", "true");
});

test("A form submits the date as YYYY-MM-DD, and a range as its two names", async ({ mount }) => {
  const component = await mount(
    <form>
      <DatePicker label="Walk date" name="walkDate" locale="en-NZ" defaultValue="2026-12-13" />
      <DatePicker label="Empty" name="empty" locale="en-NZ" />
      <DateRangePicker label="Stay" startName="from" endName="to" locale="en-NZ" defaultValue={{ start: "2026-12-18", end: "2026-12-22" }} />
    </form>
  );
  const data = await component.evaluate((form) => Object.fromEntries(new FormData(form as HTMLFormElement)));
  expect(data).toEqual({ walkDate: "2026-12-13", empty: "", from: "2026-12-18", to: "2026-12-22" });
});

test("A standalone Calendar picks a day and moves by month", async ({ mount, page }) => {
  let picked = "";
  const component = await mount(<Calendar aria-label="Walk date" locale="en-NZ" defaultValue="2026-12-13" onChange={(iso: string) => { picked = iso; }} />);
  await component.getByRole("button", { name: "Next", exact: true }).first().click();
  await expect(component.getByRole("heading")).toContainText("January 2027");
  await component.getByRole("button", { name: /, 9 January 2027/ }).click();
  await expect.poll(() => picked).toBe("2027-01-09");
  await page.keyboard.press("PageUp");
  await expect(component.getByRole("heading")).toContainText("December 2026");
});

test("firstDayOfWeek changes the first column", async ({ mount }) => {
  const component = await mount(
    <div>
      <Calendar aria-label="Monday first" locale="en-NZ" defaultValue="2026-12-13" />
      <Calendar aria-label="Sunday first" locale="en-NZ" defaultValue="2026-12-13" firstDayOfWeek="sun" />
    </div>
  );
  const first = (name: string) => component.getByRole("application", { name: new RegExp(name) }).locator("th").first();
  await expect(first("Monday first")).toHaveText("Mon");
  await expect(first("Sunday first")).toHaveText("Sun");
});
