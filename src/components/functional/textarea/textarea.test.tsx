import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { Textarea } from "./textarea";

test("Renders the Textarea with helper text and a count", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(
    <div style={{ width: 360, display: "grid", gap: 16, padding: 4 }}>
      <Textarea label="Reason" helperText="Explain what changed." maxLength={200} showCount defaultValue="Late invoice for March." />
      <Textarea label="Reason" error="Tell us why you are amending this return." />
    </div>
  );
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("Label, helper, error and count reach the textarea", async ({ mount, page }) => {
  await mount(
    <div>
      <Textarea label="Reason" helperText="Explain what changed." maxLength={10} showCount required />
      <Textarea label="Notes" error="Too short" />
    </div>
  );
  const reason = page.getByRole("textbox", { name: "Reason" });
  await expect(reason).toHaveAccessibleDescription("Explain what changed. 0 / 10 characters");
  await expect(reason).toHaveAttribute("required", "");
  await reason.fill("Late invoice for March");
  await expect(reason).toHaveValue("Late invoi");
  await expect(page.getByText("10 / 10")).toBeVisible();
  const notes = page.getByRole("textbox", { name: "Notes" });
  await expect(notes).toHaveAttribute("aria-invalid", "true");
  await expect(notes).toHaveAccessibleDescription("Too short");
});

test("autoResize grows with the content", async ({ mount, page }) => {
  await mount(<div style={{ width: 300 }}><Textarea label="Notes" autoResize rows={2} /></div>);
  const notes = page.getByRole("textbox", { name: "Notes" });
  const before = (await notes.boundingBox())!.height;
  await notes.fill("one\ntwo\nthree\nfour\nfive\nsix");
  await expect.poll(async () => (await notes.boundingBox())!.height).toBeGreaterThan(before + 40);
});

test("Controlled value stays put and reports each change", async ({ mount, page }) => {
  let changes = 0;
  await mount(<Textarea label="Notes" value="" onChange={() => changes++} />);
  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.press("a");
  await expect.poll(() => changes).toBe(1);
  await expect(notes).toHaveValue("");
});

test("autoResize fits again when the width changes, and when it is first shown", async ({ mount, page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const words = "A long note that wraps over more lines in a narrow column. ".repeat(4);
  await mount(
    <div data-testid="column" style={{ width: 600, display: "none" }}><Textarea aria-label="Notes" autoResize rows={1} defaultValue={words} /></div>
  );
  const notes = page.getByRole("textbox", { name: "Notes" });
  const column = page.getByTestId("column");
  const height = async () => (await notes.boundingBox())!.height;
  const fits = () => notes.evaluate((el) => el.scrollHeight <= el.clientHeight + 1);
  await column.evaluate((el) => { el.style.display = "block"; });
  await expect.poll(fits).toBe(true);
  // The theme's font is here, and the box has been fitted to it.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
  });
  const wide = await height();
  await column.evaluate((el) => { el.style.width = "220px"; });
  await expect.poll(height).toBeGreaterThan(wide + 40);
  await expect.poll(fits).toBe(true);
  await column.evaluate((el) => { el.style.width = "600px"; });
  await expect.poll(height).toBe(wide);
  expect(errors).toEqual([]);
});
