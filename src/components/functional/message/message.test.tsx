import { expect, test } from "@playwright/experimental-ct-react";
import { FilesOnlyMessageHarness, FoldedMessageHarness, MessageHarness } from "./message.harness";
import { Message } from "./message";

const isTouch = (page: import("playwright").Page) => page.evaluate(() => matchMedia("(pointer: coarse)").matches);

for (const mode of ["light", "dark"] as const) {
  test(`Renders someone else's message and the reader's own (${mode})`, async ({ mount, page }) => {
    const component = await mount(<MessageHarness mode={mode} />);
    await page.getByRole("article", { name: "Aroha" }).hover();
    await expect(component).toHaveScreenshot(`message-${mode}.png`, { animations: "disabled" });
  });
}

test("Each message is an article named for its author", async ({ mount, page }) => {
  await mount(<MessageHarness />);
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("article", { name: "Aroha" })).toContainText("9:14 am");
  await expect(page.getByRole("article", { name: "You" })).toContainText("I'll bring both.");
});

test("The bar appears for the pointer and the keyboard, and its buttons act", async ({ mount, page }) => {
  test.skip(await isTouch(page), "a touch screen shows the bar all the time");
  const chosen: string[] = [];
  await mount(<MessageHarness onChoose={(key) => { chosen.push(key); }} />);
  const message = page.getByRole("article", { name: "Aroha" });
  const bar = message.getByRole("toolbar", { name: "Message actions" });
  const seen = () => bar.evaluate((el) => getComputedStyle(el).opacity);
  await page.mouse.move(1, 1);
  expect(await seen()).toBe("0");
  await message.hover();
  expect(await seen()).toBe("1");
  await message.getByRole("button", { name: "Copy" }).click();
  await page.mouse.move(1, 1);
  await message.getByRole("button", { name: "Listen" }).focus();
  expect(await seen()).toBe("1");
  await page.keyboard.press("ArrowRight");
  await expect(message.getByRole("button", { name: "React" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => chosen).toEqual(["copy", "react"]);
});

test("The bar leaves what's at the top of a message free to press", async ({ mount, page }) => {
  test.skip(await isTouch(page), "a touch screen has no floating bar");
  await mount(<FilesOnlyMessageHarness />);
  const message = page.getByRole("article", { name: "You" });
  const file = message.getByRole("button", { name: /hut\.pdf/ });
  await file.hover();
  await expect(message.getByRole("toolbar")).toHaveCSS("opacity", "1");
  // Playwright refuses to press something another element covers.
  await file.click({ timeout: 2000 });
  await expect(page.getByText("Opened")).toBeVisible();
});

test("The bar stays while something in it is on", async ({ mount, page }) => {
  await mount(<MessageHarness listening />);
  await page.mouse.move(1, 1);
  const message = page.getByRole("article", { name: "Aroha" });
  await expect(message.getByRole("button", { name: "Listen" })).toHaveAttribute("aria-pressed", "true");
  expect(await message.getByRole("toolbar").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
});

test("The same menu opens from More and where the message is pressed", async ({ mount, page }) => {
  const chosen: string[] = [];
  await mount(<MessageHarness onChoose={(key) => { chosen.push(key); }} />);
  const message = page.getByRole("article", { name: "Aroha" });
  await message.hover();
  await message.getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Quote in reply"]);
  await page.getByRole("menuitem", { name: "Quote in reply" }).click();
  await expect(page.getByRole("menu")).toBeHidden();
  await message.getByRole("button", { name: /hut\.pdf/ }).click({ button: "right" });
  await expect(page.getByRole("menuitem")).toHaveText(["Download", "Quote in reply"]);
  await page.getByRole("menuitem", { name: "Download" }).click();
  await expect.poll(() => chosen).toEqual(["quote", "download"]);
});

test("Reactions say who gave them, and pressing one reports it", async ({ mount, page }) => {
  const given: string[] = [];
  await mount(<MessageHarness onReact={(key) => { given.push(key); }} />);
  const mine = page.getByRole("button", { name: "Thumbs up, from you and Priya" });
  await expect(mine).toHaveAttribute("aria-pressed", "true");
  await expect(mine).toContainText("2");
  const theirs = page.getByRole("button", { name: "Heart, from Priya" });
  await expect(theirs).toHaveAttribute("aria-pressed", "false");
  await theirs.click();
  await expect.poll(() => given).toEqual(["heart"]);
});

test("A long message folds, and Show all opens it", async ({ mount, page }) => {
  await mount(<FoldedMessageHarness />);
  const more = page.getByRole("button", { name: "Show all" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  const tall = () => page.getByRole("article").evaluate((el) => el.getBoundingClientRect().height);
  const before = await tall();
  await more.click();
  await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
  expect(await tall()).toBeGreaterThan(before * 2);
});

test("A message just past the limit doesn't fold", async ({ mount, page }) => {
  await mount(<FoldedMessageHarness lines={4} />);
  await expect(page.getByRole("button", { name: "Show all" })).toHaveCount(0);
});

test("While it is on its way a message says so and offers nothing to do", async ({ mount, page }) => {
  await mount(<Message from="self" author="You" pending="Sending" menu={[{ key: "edit", label: "Edit" }]}>On my way.</Message>);
  await expect(page.getByRole("status")).toHaveText("Sending");
  await expect(page.getByRole("toolbar")).toHaveCount(0);
  await page.getByText("On my way.").click({ button: "right" });
  await expect(page.getByRole("menu")).toHaveCount(0);
});
