import { expect, test } from "@playwright/experimental-ct-react";
import { settleAnimations } from "../../../../test-setup/animations";
import { ContextMenuHarness, ContextMenuListHarness } from "./context-menu.harness";

const NOTE = "The gate sticks after rain.";

test("A right-click opens the menu where it was pressed", async ({ mount, page }) => {
  await mount(<ContextMenuHarness />);
  const box = (await page.getByText(NOTE).boundingBox())!;
  const at = { x: box.x + 40, y: box.y + 8 };
  await page.mouse.click(at.x, at.y, { button: "right" });
  const menu = page.getByRole("menu", { name: "Note from Aroha" });
  await expect(menu).toBeVisible();
  await settleAnimations(page);
  const panel = (await menu.boundingBox())!;
  expect(Math.abs(panel.x - at.x)).toBeLessThan(12);
  expect(Math.abs(panel.y - at.y)).toBeLessThan(12);
  await expect(page).toHaveScreenshot("context-menu.png", { animations: "disabled" });
});

test("Choosing an entry calls it, closes the menu and gives focus back", async ({ mount, page }) => {
  const chosen: string[] = [];
  await mount(<ContextMenuHarness onChoose={(key) => chosen.push(key)} />);
  const file = page.getByRole("button", { name: "gate.jpg" });
  await file.focus();
  await page.keyboard.press("Shift+F10");
  // Headless browsers don't all send the event for the key, so send it as they do.
  if (!(await page.getByRole("menu").isVisible())) await file.dispatchEvent("contextmenu", { bubbles: true, cancelable: true, button: 0 });
  await expect(page.getByRole("menu")).toBeVisible();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await expect(page.getByRole("menu")).toBeHidden();
  await expect.poll(() => chosen).toEqual(["edit"]);
  await expect(file).toBeFocused();
});

test("Entries are built from what was pressed", async ({ mount, page }) => {
  await mount(<ContextMenuHarness />);
  await page.getByText(NOTE).click({ button: "right" });
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Download" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await page.getByRole("button", { name: "gate.jpg" }).click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "Download" })).toBeVisible();
});

test("Another right-click moves the menu to what is under it", async ({ mount, page }) => {
  await mount(<ContextMenuHarness />);
  await page.getByText(NOTE).click({ button: "right" });
  await expect(page.getByRole("menu", { name: "Note from Aroha" })).toBeVisible();
  // Beside the first menu, over the second note's far edge.
  const second = (await page.getByText("I can bring the drill.").boundingBox())!;
  await page.mouse.click(second.x + 4, second.y + second.height / 2, { button: "right" });
  await expect(page.getByRole("menu", { name: "Note from Sione" })).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(1);
});

for (const [what, props, name] of [
  ["a link", {}, "The gate job"],
  ["a menu that is off", { disabled: true }, NOTE],
  ["an empty menu", { empty: true }, NOTE],
] as const) {
  test(`The browser keeps its own menu on ${what}`, async ({ mount, page }) => {
    await mount(<ContextMenuHarness {...props} />);
    const prevented = page.evaluate(() => new Promise<boolean>((done) => window.addEventListener("contextmenu", (event) => done(event.defaultPrevented), { once: true })));
    await page.getByText(name).click({ button: "right" });
    expect(await prevented).toBe(false);
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
}

test("Arrows move along a row of choices and past it as one line", async ({ mount, page }) => {
  await mount(<ContextMenuHarness />);
  await page.getByText(NOTE).click({ button: "right" });
  await expect(page.getByRole("menu")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const up = page.getByRole("menuitemcheckbox", { name: "Thumbs up" });
  await expect(up).toBeFocused();
  await expect(up).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitemcheckbox", { name: "Thumbs down" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(up).toBeFocused();
});

test("One menu covers a list of links and knows which was pressed", async ({ mount, page }) => {
  await mount(<ContextMenuListHarness />);
  await page.getByRole("link", { name: "Hut" }).click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "Rename hut" })).toBeVisible();
  await expect(page).not.toHaveURL(/#hut/);
});

test.describe("On a touch screen", () => {
  test.use({ hasTouch: true });

  test("A long press opens the menu, a short one or a scroll does not", async ({ mount, page }) => {
    await mount(<ContextMenuHarness />);
    const note = page.getByText(NOTE);
    const touch = (type: string, dx = 0) => note.evaluate((el, [kind, shift]) => {
      const box = el.getBoundingClientRect();
      const point = { identifier: 1, target: el, clientX: box.x + 20 + (shift as number), clientY: box.y + 8 };
      const list = kind === "touchend" ? [] : [point];
      // WebKit won't let a script make a Touch, so put the points on a plain event.
      const event = new Event(kind as string, { bubbles: true, cancelable: true });
      el.dispatchEvent(Object.assign(event, { touches: list, targetTouches: list, changedTouches: [point] }));
    }, [type, dx] as const);
    const menu = page.getByRole("menu");

    await touch("touchstart");
    await touch("touchend");
    await page.waitForTimeout(600);
    await expect(menu).toHaveCount(0);

    await touch("touchstart");
    await touch("touchmove", 30);
    await page.waitForTimeout(600);
    await expect(menu).toHaveCount(0);
    await touch("touchend", 30);

    await touch("touchstart");
    await expect(menu).toBeVisible();
    await touch("touchend");
    await expect(menu).toBeVisible();
  });
});
