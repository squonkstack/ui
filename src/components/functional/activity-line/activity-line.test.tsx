import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { CheckIcon, SearchIcon } from "../../functional-primitive/icon/icon";
import { ActivityLine, ActivityList } from "./activity-line";

for (const mode of ["light", "dark"] as const) {
  test(`Renders a piece of work with its steps (${mode})`, { tag: "@visual" }, async ({ mount }) => {
    const component = await mount(
      <SquonkThemeProvider mode={mode}>
        <div style={{ inlineSize: 420, padding: 8 }}>
          <ActivityLine start={<CheckIcon />} label="Planned the trip" end="12 s" defaultOpen>
            <ActivityList label="Steps">
              <ActivityLine start={<SearchIcon />} label="Searched the timetable" detail="Wellington to Napier, any service on Friday that gets in before 3 pm" end="9:14 am" />
              <ActivityLine label="Read the calendar" onSelect={() => {}} />
            </ActivityList>
          </ActivityLine>
        </div>
      </SquonkThemeProvider>
    );
    await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  });
}

test("A line with something inside opens and closes from the keyboard", async ({ mount, page }) => {
  const changes: boolean[] = [];
  await mount(<ActivityLine label="Searched" onOpenChange={(open) => { changes.push(open); }}>Two results</ActivityLine>);
  const line = page.getByRole("button", { name: "Searched" });
  await expect(line).toHaveAttribute("aria-expanded", "false");
  // Closed, the panel is hidden="until-found", which Playwright takes for visible in WebKit, so ask the browser.
  const seen = () => page.getByText("Two results").evaluate((el) => el.checkVisibility());
  await expect.poll(seen).toBe(false);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(line).toHaveAttribute("aria-expanded", "true");
  await expect.poll(seen).toBe(true);
  await page.keyboard.press("Space");
  await expect.poll(seen).toBe(false);
  await expect.poll(() => changes).toEqual([true, false]);
});

test("A line that leads somewhere is a button, and a plain one is only words", async ({ mount }) => {
  let pressed = 0;
  const component = await mount(
    <ActivityList label="Steps">
      <ActivityLine label="Timetable finder" onSelect={() => { pressed++; }} />
      <ActivityLine label="Read the calendar" />
    </ActivityList>
  );
  await component.getByRole("button", { name: "Timetable finder" }).click();
  await expect.poll(() => pressed).toBe(1);
  await expect(component.getByRole("button")).toHaveCount(1);
  await expect(component.getByRole("listitem")).toHaveCount(2);
});

test("Steps inside a line keep their own state", async ({ mount, page }) => {
  await mount(
    <ActivityLine label="Trip" defaultOpen>
      <ActivityList label="Steps"><ActivityLine label="Search">Two results</ActivityLine></ActivityList>
    </ActivityLine>
  );
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Two results")).toBeVisible();
  await expect(page.getByRole("button", { name: "Trip" })).toHaveAttribute("aria-expanded", "true");
});

test("A long detail is cut short on one line", async ({ mount }) => {
  const component = await mount(<div style={{ inlineSize: 260 }}><ActivityLine label="Searched" detail={"a long detail ".repeat(12)} end="now" /></div>);
  const size = await component.evaluate((el) => ({ wide: el.scrollWidth, tall: el.getBoundingClientRect().height }));
  expect(size.wide).toBeLessThanOrEqual(260);
  expect(size.tall).toBeLessThan(48);
});
