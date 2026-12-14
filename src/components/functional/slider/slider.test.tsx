import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { Card } from "../../layout/card/card";
import { SliderHarness } from "./slider.harness";
import { Slider } from "./slider";

for (const mode of ["light", "dark"] as const) {
  test(`Renders the Slider (${mode} mode)`, async ({ mount, page }) => {
    await mount(
      <SquonkThemeProvider mode={mode}>
        <Card>
          <div style={{ display: "grid", gap: 24, padding: 16, width: 320 }}>
            <Slider label="Call volume" locale="en-NZ" defaultValue={40} />
            <Slider label="Confidence" locale="en-NZ" formatOptions={{ style: "percent" }} maxValue={1} step={0.05} defaultValue={0.7} helperText="How sure are you?" />
            <Slider label="Price range" locale="en-NZ" defaultValue={[20, 80] as const} formatOptions={{ style: "currency", currency: "NZD", maximumFractionDigits: 0 }} />
            <Slider label="Party size" locale="en-NZ" minValue={1} maxValue={20} defaultValue={12} error="Walks take up to 10 people" />
            <Slider label="Disabled" locale="en-NZ" defaultValue={60} disabled />
          </div>
        </Card>
      </SquonkThemeProvider>
    );
    await expect(page).toHaveScreenshot(`slider-${mode}.png`);
  });
}

test("Keyboard: arrows step, Home and End go to the ends, and onChangeEnd follows", async ({ mount }) => {
  const component = await mount(<SliderHarness locale="en-NZ" defaultValue={40} step={5} />);
  const thumb = component.getByRole("slider", { name: "Volume" });
  await expect(thumb).toHaveValue("40");
  await thumb.focus();
  await thumb.press("ArrowRight");
  await expect(thumb).toHaveValue("45");
  await expect(component.getByTestId("value")).toHaveText("45");
  await expect(component.getByTestId("end")).toHaveText("45");
  await thumb.press("ArrowLeft");
  await thumb.press("ArrowLeft");
  await expect(thumb).toHaveValue("35");
  await thumb.press("End");
  await expect(thumb).toHaveValue("100");
  await thumb.press("Home");
  await expect(thumb).toHaveValue("0");
});

test("The formatted value is shown and announced", async ({ mount }) => {
  const component = await mount(<Slider label="Confidence" locale="en-NZ" formatOptions={{ style: "percent" }} maxValue={1} step={0.05} defaultValue={0.7} />);
  await expect(component.getByText("70%")).toBeVisible();
  await expect(component.getByRole("slider", { name: "Confidence" })).toHaveAttribute("aria-valuetext", "70%");
});

test("A range has two named thumbs that can't cross", async ({ mount }) => {
  const component = await mount(<SliderHarness locale="en-NZ" defaultValue={[20, 30] as const} step={10} thumbLabels={["Lowest", "Highest"]} />);
  const low = component.getByRole("slider", { name: "Lowest" });
  const high = component.getByRole("slider", { name: "Highest" });
  await expect(low).toHaveValue("20");
  await expect(high).toHaveValue("30");
  await low.focus();
  await low.press("ArrowRight");
  await low.press("ArrowRight");
  await expect(low).toHaveValue("30");
  await expect(component.getByTestId("value")).toHaveText("30,30");
  await high.focus();
  await high.press("ArrowRight");
  await expect(component.getByTestId("value")).toHaveText("30,40");
});

test("Pressing the track moves the thumb there", async ({ mount, page }) => {
  const component = await mount(<SliderHarness locale="en-NZ" defaultValue={0} showValue={false} />);
  const thumb = component.getByRole("slider", { name: "Volume" });
  // The input sits in a visually hidden wrapper inside the thumb, inside the track.
  const box = await thumb.locator("xpath=ancestor::div[3]").boundingBox();
  if (!box) throw new Error("no track");
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
  const value = Number(await thumb.inputValue());
  expect(value).toBeGreaterThan(65);
  expect(value).toBeLessThan(85);
});

test("Helper text and errors describe the thumbs", async ({ mount }) => {
  const component = await mount(
    <div>
      <Slider label="Confidence" helperText="How sure are you?" />
      <Slider label="Party size" helperText="How sure are you?" error="Up to 10 people" />
    </div>
  );
  const confidence = component.getByRole("slider", { name: "Confidence" });
  await expect(confidence).toHaveAccessibleDescription("How sure are you?");
  await expect(confidence).not.toHaveAttribute("aria-invalid", "true");
  const party = component.getByRole("slider", { name: "Party size" });
  await expect(party).toHaveAccessibleDescription("Up to 10 people");
  await expect(party).toHaveAttribute("aria-invalid", "true");
  await expect(component.getByText("Up to 10 people")).toHaveAttribute("aria-live", "polite");
});

test("A disabled slider can't be focused or moved", async ({ mount }) => {
  const component = await mount(<Slider label="Volume" defaultValue={30} disabled />);
  await expect(component.getByRole("slider", { name: "Volume" })).toBeDisabled();
});

test("A form submits the value, and a range submits both ends", async ({ mount }) => {
  const component = await mount(
    <form>
      <Slider label="Volume" name="volume" defaultValue={30} />
      <Slider label="Price" name="price" defaultValue={[10, 90] as const} />
    </form>
  );
  const data = await component.evaluate((form) => {
    const formData = new FormData(form as HTMLFormElement);
    return { volume: formData.getAll("volume"), price: formData.getAll("price") };
  });
  expect(data).toEqual({ volume: ["30"], price: ["10", "90"] });
});

test("A vertical slider steps with the up and down arrows", async ({ mount }) => {
  const component = await mount(
    <div style={{ height: 200 }}>
      <Slider label="Bass" orientation="vertical" defaultValue={50} />
    </div>
  );
  const thumb = component.getByRole("slider", { name: "Bass" });
  await expect(thumb).toHaveAttribute("aria-orientation", "vertical");
  await thumb.focus();
  await thumb.press("ArrowUp");
  await expect(thumb).toHaveValue("51");
});
