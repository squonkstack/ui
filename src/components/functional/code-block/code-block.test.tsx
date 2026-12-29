import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { CodeBlock } from "./code-block";

const CODE = '{\n  "on": "sunset"\n}';

for (const mode of ["light", "dark"] as const) {
  test(`Renders a code block (${mode})`, { tag: "@visual" }, async ({ mount }) => {
    const component = await mount(
      <SquonkThemeProvider mode={mode}><div style={{ inlineSize: 320 }}><CodeBlock code={CODE} language="JSON" /></div></SquonkThemeProvider>
    );
    await component.hover();
    await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  });
}

test("The block is named for its language, reachable by keyboard, and its button follows", async ({ mount, page }) => {
  await mount(<CodeBlock code={CODE} language="JSON" />);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("region", { name: "JSON code" })).toBeFocused();
  await page.keyboard.press("Tab");
  const copy = page.getByRole("button", { name: "Copy code" });
  await expect(copy).toBeFocused();
  await expect(copy).toBeVisible();
});

test("Long lines scroll by default and fold with wrap", async ({ mount }) => {
  const long = "word ".repeat(80).trim();
  const component = await mount(
    <div style={{ inlineSize: 240 }}><CodeBlock code={long} language="Log" /><CodeBlock code={long} language="Folded" wrap copy={false} /></div>
  );
  const spills = (name: string) => component.getByRole("region", { name }).evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(await spills("Log code")).toBe(true);
  expect(await spills("Folded code")).toBe(false);
  await expect(component.getByRole("button")).toHaveCount(1);
});
