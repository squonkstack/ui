import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { ScrollBox } from "./scroll-box";

test("Default render of the ScrollBox component", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(
    <ScrollBox maxHeight="120px">
      <div style={{ height: 400 }}>Brand spanking new component</div>
    </ScrollBox>
  );
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("ScrollBox is a tab stop, so the keyboard can scroll content with nothing focusable", async ({ mount, page }) => {
  const component = await mount(
    <ScrollBox maxHeight="120px">
      <div style={{ height: 400 }}>Long content</div>
    </ScrollBox>
  );
  await page.keyboard.press("Tab");
  await expect(component).toBeFocused();
  await page.keyboard.press("End");
  await expect.poll(() => component.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test("ScrollBox leaves the tab order when tabIndex is -1", async ({ mount }) => {
  const component = await mount(
    <ScrollBox maxHeight="120px" tabIndex={-1}>
      <div style={{ height: 400 }}>Long content</div>
    </ScrollBox>
  );
  await expect(component).toHaveAttribute("tabindex", "-1");
});
