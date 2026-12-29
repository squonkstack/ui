import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { Button } from "./functional/button/button";
import { Calendar } from "./functional/date-picker/date-picker";
import { MessageHarness } from "./functional/message/message.harness";
import { Meter } from "./functional/meter/meter";
import { NavListHarness } from "./functional/nav-list/nav-list.harness";
import { Pagination } from "./functional/pagination/pagination";
import { ProgressBar } from "./functional/progress-bar/progress-bar";
import { Slider } from "./functional/slider/slider";
import { Switch } from "./functional/switch/switch";
import { Tabs } from "./functional/tabs/tabs";
import { VStack } from "./layout-primitive/vstack/vstack";

// Windows high contrast and other forced-colour modes drop background fills,
// so a state drawn only as a fill must be redrawn in system colours.
// Chromium is the engine that emulates the mode.
test.beforeEach(async ({ page, browserName }) => {
  test.skip(
    browserName !== "chromium",
    "forced-colours emulation is Chromium's"
  );
  await page.emulateMedia({ forcedColors: "active" });
});

const background = (element: Element) =>
  getComputedStyle(element).backgroundColor;

test("In forced colours a switch shows its track and thumb, and on differs from off", async ({
  mount,
}) => {
  const component = await mount(
    <VStack gap="md">
      <Switch label="Off" />
      <Switch label="On" defaultChecked />
    </VStack>
  );
  const tracks = component.locator("[data-register]");
  const off = await tracks.nth(0).evaluate(background);
  const on = await tracks.nth(1).evaluate(background);
  expect(on).not.toBe(off);
  const border = await tracks
    .nth(0)
    .evaluate((element) => getComputedStyle(element).borderTopWidth);
  expect(border).not.toBe("0px");
});

test("In forced colours the selected tab and the current page differ from their neighbours", async ({
  mount,
}) => {
  const component = await mount(
    <VStack gap="md">
      <Tabs
        listLabel="Sections"
        items={[
          { value: "one", label: "Overview", content: "One" },
          { value: "two", label: "Payments", content: "Two" },
        ]}
      />
      <Pagination count={50} page={2} onPageChange={() => {}} />
    </VStack>
  );
  const selected = await component
    .getByRole("tab", { name: "Overview" })
    .evaluate(background);
  const other = await component
    .getByRole("tab", { name: "Payments" })
    .evaluate(background);
  expect(selected).not.toBe(other);
  const current = await component
    .locator('[aria-current="page"]')
    .evaluate(background);
  const neighbour = await component
    .getByRole("button", { name: "Page 3", exact: true })
    .evaluate(background);
  expect(current).not.toBe(neighbour);
});

test(
  "In forced colours a slider, a progress bar and a meter keep their track and fill",
  { tag: "@visual" },
  async ({ mount, page }) => {
    await mount(
      <div style={{ width: 320, padding: 16 }}>
        <VStack gap="lg">
          <Switch label="Auto-save drafts" defaultChecked />
          <Slider label="Volume" defaultValue={40} />
          <ProgressBar label="Uploading" value={40} />
          <Meter label="Credit used" value={81} />
        </VStack>
      </div>
    );
    await expect(await page.screenshot()).toMatchSnapshot(
      "forced-colors-fills.png"
    );
  }
);

test(
  "In forced colours tabs, pagination, navigation and a calendar show what is selected",
  { tag: "@visual" },
  async ({ mount, page }) => {
    // Pin today so the calendar's "today" ring does not move.
    await page.clock.setFixedTime(new Date("2026-12-10T10:00:00"));
    await mount(
      <div style={{ width: 360, padding: 16 }}>
        <VStack gap="lg">
          <Tabs
            listLabel="Sections"
            items={[
              { value: "one", label: "Overview", content: "One" },
              { value: "two", label: "Payments", content: "Two" },
            ]}
          />
          <Pagination count={50} page={2} onPageChange={() => {}} />
          <NavListHarness />
          <Calendar
            aria-label="Walk date"
            locale="en-NZ"
            defaultValue="2026-12-13"
          />
        </VStack>
      </div>
    );
    await expect(await page.screenshot({ fullPage: true })).toMatchSnapshot(
      "forced-colors-selection.png"
    );
  }
);

test("In forced colours a button that is on and a reaction you gave differ from the others", async ({ mount, page }) => {
  const component = await mount(
    <div>
      <Button pressed>On</Button>
      <Button pressed={false}>Off</Button>
      <MessageHarness />
    </div>
  );
  const look = (name: string) => component.getByRole("button", { name, exact: true }).evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.color, style.borderTopColor].join();
  });
  expect(await look("On")).not.toBe(await look("Off"));
  await page.mouse.move(1, 1);
  expect(await look("Thumbs up, from you and Priya, 2")).not.toBe(await look("Heart, from Priya"));
});
