import { expect, test } from "@playwright/experimental-ct-react";
import { CopyButton } from "./copy-button";

/** Stands in for the clipboard, which test browsers guard with a permission. */
const clipboard = (works: boolean) => (page: import("playwright").Page) => page.evaluate((ok) => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: (text: string) => { (window as unknown as { copied?: string }).copied = text; return ok ? Promise.resolve() : Promise.reject(new Error("refused")); } },
  });
}, works);

test("Renders the copy button", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(<CopyButton text="hello" />);
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("Copies the text, says so, then goes back", async ({ mount, page }) => {
  let copied = 0;
  await mount(<CopyButton text="the link" label="Copy link" onCopied={() => { copied++; }} />);
  await clipboard(true)(page);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copied?: string }).copied)).toBe("the link");
  await expect.poll(() => copied).toBe(1);
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
});

test("Claims nothing when the browser refuses", async ({ mount, page }) => {
  let copied = 0;
  await mount(<CopyButton text="the link" onCopied={() => { copied++; }} />);
  await clipboard(false)(page);
  await page.getByRole("button", { name: "Copy" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { copied?: string }).copied)).toBe("the link");
  await expect(page.getByRole("button", { name: "Copied" })).toHaveCount(0);
  expect(copied).toBe(0);
});
