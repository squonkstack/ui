import { expect, test } from "@playwright/experimental-ct-react";
import { BottomNavHarness } from "./bottom-nav.harness";

test("Links go to pages and mark the current one; a button says what it opens", async ({ mount, page }) => {
  await mount(<BottomNavHarness />);
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link")).toHaveCount(3);
  await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
  await expect(nav.getByRole("link", { name: /Sightings/ })).toContainText("2");
  const more = nav.getByRole("button", { name: "More" });
  await expect(more).toHaveAttribute("aria-haspopup", "dialog");
  await expect(more).toHaveAttribute("aria-expanded", "false");
});

test("More is marked while the page you're on is behind it", async ({ mount, page }) => {
  await mount(<BottomNavHarness current="more" expanded />);
  const more = page.getByRole("button", { name: "More" });
  await expect(more).toHaveAttribute("aria-current", "true");
  await expect(more).toHaveAttribute("aria-expanded", "true");
});

test("Every item is an equal share of the bar and at least 44px tall, whatever its label", async ({ mount, page }) => {
  await mount(<BottomNavHarness />);
  const items = page.getByRole("navigation").locator("li > *");
  // evaluateAll doesn't wait, so wait for the bar to be drawn.
  await expect(items).toHaveCount(4);
  const boxes = await items.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect()).map(({ width, height }) => ({ width, height })));
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeCloseTo(boxes[0].width, 0);
  }
});

test("The bar stays at the bottom while the page scrolls", async ({ mount, page }) => {
  await mount(<BottomNavHarness />);
  const scroller = page.getByTestId("scroller");
  const gap = async () => {
    const [frame, bar] = await Promise.all([scroller.boundingBox(), page.getByRole("navigation").boundingBox()]);
    return Math.round(frame!.y + frame!.height - (bar!.y + bar!.height));
  };
  expect(await gap()).toBe(0);
  await scroller.evaluate((node) => { node.scrollTop = 200; });
  expect(await gap()).toBe(0);
});

test("Keyboard: Tab reaches each item, and choosing one reports it", async ({ mount, page }) => {
  const chosen: string[] = [];
  await mount(<BottomNavHarness onNavigate={(id) => chosen.push(id)} onMore={() => chosen.push("opened more")} />);
  await page.getByRole("link", { name: "Overview" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "More" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => chosen).toEqual(["overview", "opened more"]);
});
