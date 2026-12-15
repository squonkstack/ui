import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { Sidebar } from "./sidebar";

test("Default render of the Sidebar component", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(
    
    <Sidebar>Brand spanking new component</Sidebar>
    
  );
  await expect(await component.screenshot()).toMatchSnapshot();
});


test("Sidebar width includes padding and its divider", async ({ mount }) => {
  const parent = await mount(
    <div style={{ display: "flex", width: 300 }}>
      <Sidebar>Navigation</Sidebar>
      {/* Clipped, so a wider fallback font in another engine cannot widen the row. */}
      <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>Content</div>
    </div>,
  );
  const sidebar = parent.locator("aside");
  expect((await sidebar.boundingBox())?.width).toBeCloseTo(240, 2);
  expect(await parent.evaluate((node) => node.scrollWidth)).toBe(300);
});
