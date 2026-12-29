import { expect, test } from "@playwright/experimental-ct-react";
import { settleAnimations } from "../../test-setup/animations";
import { TouchTargetsHarness } from "./touch-targets.harness";

type Page = Parameters<Parameters<typeof test>[2]>[0]["page"];
type Locator = ReturnType<Page["locator"]>;

// Sizes for a finger apply where the main pointer is one, so they show in the
// phone project; every other project checks that a mouse changes nothing.
const isTouch = (page: Page) => page.evaluate(() => matchMedia("(pointer: coarse)").matches);

/** How far a press can land from the middle of a control and still hit it, both ways, in px. */
const hitArea = async (control: Locator) => {
  await control.scrollIntoViewIfNeeded();
  return control.evaluate((element) => {
    // A choice's target is its label element, which has no box of its own.
    const target = element.closest("label") ?? element;
    const from = (target === element ? element : target.querySelector("span:last-child") ?? target).getBoundingClientRect();
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    const reach = (dx: number, dy: number) => {
      let steps = 0;
      while (steps < 400 && target.contains(document.elementFromPoint(x + dx * (steps + 1), y + dy * (steps + 1)))) steps += 1;
      return steps;
    };
    return { width: reach(-1, 0) + reach(1, 0) + 1, height: reach(0, -1) + reach(0, 1) + 1 };
  });
};

const controls: [name: string, find: (page: Page) => Locator][] = [
  ["Button", (page) => page.getByRole("button", { name: "Save" })],
  ["IconButton", (page) => page.getByRole("button", { name: "Settings" })],
  ["TextField", (page) => page.getByRole("textbox", { name: "Email" })],
  ["Select", (page) => page.getByRole("button", { name: /Chapter/ })],
  ["Checkbox", (page) => page.getByRole("checkbox", { name: "Send me a copy" })],
  ["Checkbox without a label", (page) => page.getByRole("checkbox", { name: "Select all" })],
  ["Switch", (page) => page.getByRole("switch", { name: "Notifications" })],
  ["Tab", (page) => page.getByRole("tab", { name: "A" })],
  ["Pagination", (page) => page.getByRole("button", { name: /3/ })],
  ["Accordion", (page) => page.getByRole("button", { name: "Help" })],
  ["Alert's dismiss button", (page) => page.getByRole("button", { name: /dismiss|close/i })],
  ["DropdownMenu's trigger", (page) => page.getByRole("button", { name: "Row actions" })],
  ["NavList", (page) => page.getByRole("link", { name: "Payments" })],
  ["ActivityLine", (page) => page.getByRole("button", { name: "Three steps" })],
  ["Message's action", (page) => page.getByRole("button", { name: "Copy" })],
  ["Message's reaction", (page) => page.getByRole("button", { name: "Thumbs up" })],
  ["MessageComposer's attach button", (page) => page.getByRole("button", { name: "Attach files" })],
  ["MessageComposer's send button", (page) => page.getByRole("button", { name: "Send" })],
  ["Attachment's remove button", (page) => page.getByRole("button", { name: "Remove hut.pdf" })],
];

for (const register of ["default", "compact"] as const) {
  test(`Under a finger every control is at least 44px each way (${register} register)`, async ({ mount, page }) => {
    test.skip(!(await isTouch(page)), "needs a touch screen");
    await mount(<TouchTargetsHarness register={register} />);
    await settleAnimations(page);
    for (const [name, find] of controls) {
      const area = await hitArea(find(page));
      // 43: an edge on a half pixel loses one step.
      expect(area.height, `${name} height`).toBeGreaterThanOrEqual(43);
      expect(area.width, `${name} width`).toBeGreaterThanOrEqual(43);
    }
  });
}

test("Text typed on a touch screen is at least 16px, so iOS doesn't zoom, and help text at least 13px", async ({ mount, page }) => {
  test.skip(!(await isTouch(page)), "needs a touch screen");
  await mount(<TouchTargetsHarness register="compact" />);
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveCSS("font-size", "16px");
  await expect(page.getByRole("textbox", { name: "Message Aroha" })).toHaveCSS("font-size", "16px");
  await expect(page.getByText("Where we write to you.")).toHaveCSS("font-size", "13px");
});

test("With a mouse, or with the theme's touch sizes at 0px, controls keep the register's size", async ({ mount, page }) => {
  await mount(<TouchTargetsHarness register="compact" off={await isTouch(page)} />);
  const height = async (locator: Locator) => Math.round((await locator.boundingBox())!.height);
  expect(await height(page.getByRole("button", { name: "Save" }))).toBe(28);
  expect(await height(page.getByRole("textbox", { name: "Email" }))).toBe(28);
  expect(await height(page.getByRole("button", { name: "Settings" }))).toBe(28);
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveCSS("font-size", "14px");
});
