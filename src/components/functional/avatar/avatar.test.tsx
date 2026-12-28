import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import Color from "color";
import { Avatar } from "./avatar";
import { AiIcon } from "../../functional-primitive/icon/icon";
import { Badge } from "../badge/badge";
import { Motion } from "../../animation/motion/motion";
import { SquonkThemeProvider } from "../../../theme/theme-provider";

test("Default render of the Avatar component", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(<Avatar name="Ada Lovelace" />);
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("Avatar recovers from a failed source when a new image is supplied", async ({ mount }) => {
  const component = await mount(<Avatar name="Ada" src="data:image/png;base64,invalid" />);
  // A failed image stays in the DOM, hidden, and the initials show instead.
  await expect(component.locator("img")).toBeHidden();
  await expect(component.getByText("AD")).toBeVisible();
  await component.update(<Avatar name="Ada" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3C/svg%3E" />);
  await expect(component.locator("img")).toBeVisible();
  await expect(component.locator("img")).toHaveJSProperty("complete", true);
  await expect(component.getByText("AD")).toBeHidden();
  await expect(component).toHaveAccessibleName("Ada");
});

for (const mode of ["light", "dark"] as const) {
  test(`Avatar shows an icon in place of initials, in a tone the theme added (${mode})`, async ({ mount }) => {
    const component = await mount(
      <SquonkThemeProvider mode={mode} addedColorPrimitives={{ violet: { light: "#7c3aed", dark: "#a78bfa" } }}>
        <Avatar name="Assistant" icon={<AiIcon />} tone="violet" shape="rounded" />
        <Avatar name="Assistant" />
      </SquonkThemeProvider>,
    );
    const toned = component.getByRole("img", { name: "Assistant" }).first();
    await expect(toned.locator("svg")).toBeVisible();
    await expect(toned).not.toContainText("AS");
    const colors = (index: number) =>
      component.getByRole("img", { name: "Assistant" }).nth(index).evaluate((node) => {
        const s = getComputedStyle(node);
        return { background: s.backgroundColor, color: s.color };
      });
    const own = await colors(0);
    // The tone's fill, not the colour worked out from the name, with an icon that stands out on it.
    expect(own.background).not.toBe((await colors(1)).background);
    expect(Color(own.color).contrast(Color(own.background))).toBeGreaterThanOrEqual(4.5);
  });
}

test("Avatar takes a Motion component's class, so a light can orbit it", async ({ mount }) => {
  const component = await mount(<Motion.Orbit><Avatar name="Assistant" icon={<AiIcon />} /></Motion.Orbit>);
  await expect(component).toHaveClass(/orbit/);
  await expect(component).toHaveAccessibleName("Assistant");
});

test("A mark sits on the avatar's top end corner, outside the picture, and is read after the name", async ({ mount }) => {
  const component = await mount(
    <div style={{ padding: 16, display: "inline-block" }}>
      <Avatar name="Kitchen" icon={<AiIcon />} tone="info" shape="rounded" mark={<Badge tone="warning" variant="count" aria-label="Needs your input on 2 things">2</Badge>} />
    </div>,
  );
  const picture = (await component.getByRole("img", { name: "Kitchen" }).boundingBox())!;
  const mark = (await component.getByLabel("Needs your input on 2 things").boundingBox())!;
  // It overhangs the top and the end edge, and is not clipped by the picture's rounded box.
  expect(mark.y).toBeLessThan(picture.y);
  expect(mark.x + mark.width).toBeGreaterThan(picture.x + picture.width);
  await expect(component.getByLabel("Needs your input on 2 things")).toBeVisible();
  // The mark is not inside the role="img" wrapper, where its words would be lost.
  await expect(component.getByRole("img", { name: "Kitchen" }).getByLabel("Needs your input on 2 things")).toHaveCount(0);
});

test("An avatar with a mark keeps the size of one without", async ({ mount }) => {
  const component = await mount(
    <div style={{ display: "flex", gap: 24, padding: 16 }}>
      <Avatar name="Plain" />
      <Avatar name="Marked" mark={<Badge tone="warning" variant="count">1</Badge>} />
    </div>,
  );
  const plain = (await component.getByRole("img", { name: "Plain" }).boundingBox())!;
  const marked = (await component.getByRole("img", { name: "Marked" }).boundingBox())!;
  expect([marked.width, marked.height]).toEqual([plain.width, plain.height]);
});
