import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { TextField } from "./text-field";
import { SuggestedAddress } from "./text-field.harness";

// when updating the snapshot, add .only so that you don"t update the snapshot for all tests, then run npm run test:update
test("Renders the TextField", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(<TextField placeholder={"placeholder"} />);
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("TextField preserves names and merges validation descriptions", async ({ mount }) => {
  const component = await mount(<><span id="external">External guidance</span><TextField label="Field" helperText="Helpful hint" aria-describedby="external" /></>);
  const field = component.getByRole("textbox", { name: "Field", exact: true });
  await expect(field).toHaveAccessibleDescription("Helpful hint External guidance");
  await component.update(<><span id="external">External guidance</span><TextField label="Field" aria-label="Custom name" helperText="Helpful hint" error="Required" aria-describedby="external" /></>);
  const invalid = component.getByRole("textbox", { name: "Custom name Field", exact: true });
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(invalid).toHaveAccessibleDescription("Required External guidance");
});

test("The label focuses the input, and required, disabled and errors reach it", async ({ mount }) => {
  const component = await mount(
    <div>
      <TextField label="Email" required />
      <TextField label="Account" disabled />
      <TextField label="Name" error="Enter your name" />
    </div>
  );
  await component.getByText("Email").click();
  const email = component.getByRole("textbox", { name: "Email" });
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("required", "");
  await expect(component.getByRole("textbox", { name: "Account" })).toBeDisabled();
  await expect(component.getByText("Enter your name")).toHaveAttribute("aria-live", "polite");
});

test("Suggestions open on click, and a pick is written in through onChange", async ({ mount, page }) => {
  const seen: string[] = [];
  const component = await mount(<SuggestedAddress onValue={(v) => seen.push(v)} />);
  const field = component.getByRole("combobox", { name: "Address" });
  await field.click();
  await expect(page.getByRole("option")).toHaveCount(2);
  await page.getByRole("option", { name: /Ollama/ }).click();
  await expect(field).toHaveValue("http://localhost:11434/v1");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  expect(seen.at(-1)).toBe("http://localhost:11434/v1");
});

test("Typed text stands: typing filters by label or value, and Enter keeps what was typed", async ({ mount, page }) => {
  const component = await mount(<SuggestedAddress />);
  const field = component.getByRole("combobox", { name: "Address" });
  await field.fill("");
  await field.pressSequentially("11434");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option")).toContainText("Ollama");
  await field.press("Enter");
  await expect(field).toHaveValue("11434");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  // The arrow opens the whole list on its first row.
  await field.press("ArrowDown");
  await expect(page.getByRole("option")).toHaveCount(2);
  await expect(page.getByRole("option").first()).toHaveAttribute("data-focused");
  await field.press("Enter");
  await expect(field).toHaveValue("https://api.openai.com/v1");
});

test("Uncontrolled suggestions submit the text under the field's name", async ({ mount, page }) => {
  const component = await mount(
    <form>
      <TextField label="Model" name="model" defaultValue="custom-model" suggestions={["gpt-5.4-mini", "gpt-5.4"]} />
    </form>
  );
  await expect(component.getByRole("combobox", { name: "Model" })).toHaveValue("custom-model");
  await component.getByRole("button", { name: "Show suggestions" }).click();
  await page.getByRole("option", { name: "gpt-5.4", exact: true }).click();
  const submitted = await component.evaluate((form) => new FormData(form as HTMLFormElement).get("model"));
  expect(submitted).toBe("gpt-5.4");
});
