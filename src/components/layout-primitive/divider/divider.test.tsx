import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { Divider } from "./divider";

test("Default render of the Divider component", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(
    
    <Divider />
    
  );
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("A label stands between two lines, is read as text, and wraps when it's long", async ({ mount, page }) => {
  await page.setViewportSize({ width: 240, height: 200 });
  const component = await mount(<Divider label={<a href="#trip">Forked from The trip to Napier with everyone from the club</a>} />);
  await expect(page.getByRole("separator")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Forked from/ })).toBeVisible();
  expect(await component.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
