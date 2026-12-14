import React from "react";
import { expect, test, type MountResult } from "@playwright/experimental-ct-react";

type Page = Parameters<Parameters<typeof test>[2]>[0]["page"];
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { Card } from "../../layout/card/card";
import { FileDropZoneHarness, FileDropZoneWithSamples } from "./file-drop-zone.harness";
import { FileDropZone } from "./file-drop-zone";

const picker = (component: MountResult) => component.locator('input[type="file"]:not([name])');
const upload = (name: string, mimeType: string, size = 1000) => ({ name, mimeType, buffer: Buffer.alloc(size) });

/** Drags files over the zone and drops them, as a browser does. */
async function drop(page: Page, component: MountResult, files: { name: string; type: string; size: number }[]) {
  // React Aria's drop button sits in a visually hidden wrapper inside the zone.
  const zone = component.getByRole("button", { name: /drop/i }).locator("xpath=ancestor::div[2]");
  // Chromium gives files made in a page no file-system entry, so React Aria
  // would skip them; a real drop has one.
  await page.evaluate(() => {
    DataTransferItem.prototype.webkitGetAsEntry = function () {
      return { isFile: this.kind === "file", isDirectory: false } as FileSystemEntry;
    };
  });
  const transfer = await page.evaluateHandle((list: { name: string; type: string; size: number }[]) => {
    const data = new DataTransfer();
    data.effectAllowed = "all";
    for (const f of list) data.items.add(new File([new Uint8Array(f.size)], f.name, { type: f.type }));
    return data;
  }, files);
  await zone.dispatchEvent("dragenter", { dataTransfer: transfer });
  await zone.dispatchEvent("dragover", { dataTransfer: transfer });
  await zone.dispatchEvent("drop", { dataTransfer: transfer });
}

for (const mode of ["light", "dark"] as const) {
  test(`Renders the FileDropZone (${mode} mode)`, async ({ mount, page }) => {
    await mount(
      <SquonkThemeProvider mode={mode}>
        <Card>
          <div style={{ display: "grid", gap: 16, padding: 16, width: 400 }}>
            <FileDropZone label="Evidence" helperText="A photo or recording, up to 10 MB." accept={["image/*", "audio/*"]} />
            <FileDropZoneWithSamples label="Attachments" multiple samples={["photo", "notes"]} />
            <FileDropZone label="Photo of the tracks" error="Add a photo of the tracks" />
          </div>
        </Card>
      </SquonkThemeProvider>
    );
    await expect(page).toHaveScreenshot(`file-drop-zone-${mode}.png`);
  });
}

test("Choosing a file adds it to the list with its size", async ({ mount }) => {
  const component = await mount(<FileDropZoneHarness />);
  await picker(component).setInputFiles([upload("squonk.jpg", "image/jpeg", 2_400_000)]);
  await expect(component.getByTestId("files")).toHaveText("squonk.jpg");
  const list = component.getByRole("list", { name: "Evidence: files added" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("squonk.jpg");
  await expect(list).toContainText("2.4 MB");
});

test("Without multiple, a new file replaces the one held", async ({ mount }) => {
  const component = await mount(<FileDropZoneHarness />);
  await picker(component).setInputFiles([upload("first.jpg", "image/jpeg")]);
  await picker(component).setInputFiles([upload("second.jpg", "image/jpeg")]);
  await expect(component.getByTestId("files")).toHaveText("second.jpg");
});

test("With multiple, files add up to maxFiles and the rest are turned away", async ({ mount }) => {
  const component = await mount(<FileDropZoneHarness multiple maxFiles={2} />);
  await picker(component).setInputFiles([upload("a.jpg", "image/jpeg"), upload("b.jpg", "image/jpeg"), upload("c.jpg", "image/jpeg")]);
  await expect(component.getByTestId("files")).toHaveText("a.jpg,b.jpg");
  await expect(component.getByTestId("rejected")).toHaveText("c.jpg:count");
  await expect(component.getByText("c.jpg wasn't added: there's no room for more files.")).toBeVisible();
});

test("Dropping files adds them, and wrong types and oversized files are turned away with a reason", async ({ mount, page }) => {
  const component = await mount(<FileDropZoneHarness multiple accept={["image/*", ".pdf"]} maxSize={1_000_000} />);
  await drop(page, component, [
    { name: "squonk.jpg", type: "image/jpeg", size: 500 },
    { name: "notes.txt", type: "text/plain", size: 500 },
    { name: "huge.png", type: "image/png", size: 2_000_000 },
  ]);
  await expect(component.getByTestId("files")).toHaveText("squonk.jpg");
  await expect(component.getByTestId("rejected")).toHaveText("notes.txt:type,huge.png:size");
  await expect(component.getByText("notes.txt isn't a type that can be added.")).toBeVisible();
  await expect(component.getByText(/huge\.png is larger than 1 MB\./)).toBeVisible();
});

test("Each file has a named remove button", async ({ mount }) => {
  const component = await mount(<FileDropZoneHarness multiple samples={["photo", "notes"]} />);
  await component.getByRole("button", { name: "Remove squonk-at-dusk.jpg" }).click();
  await expect(component.getByTestId("files")).toHaveText("field-notes.pdf");
  await expect(component.getByRole("button", { name: /^Remove/ })).toHaveCount(1);
});

test("The picker is filtered by accept and named by the label", async ({ mount }) => {
  const component = await mount(<FileDropZoneHarness accept={["image/*", ".pdf"]} helperText="Up to 10 MB" />);
  await expect(picker(component)).toHaveAttribute("accept", "image/*,.pdf");
  const button = component.getByRole("button", { name: "Evidence Choose a file" });
  await expect(button).toBeVisible();
  await expect(button).toHaveAccessibleDescription("Up to 10 MB");
});

test("Keyboard: Tab reaches the choose button and then each remove button", async ({ mount, page }) => {
  const component = await mount(
    <div>
      <button type="button">Before</button>
      <FileDropZoneHarness multiple samples={["photo"]} />
    </div>
  );
  await component.getByRole("button", { name: "Before" }).focus();
  // React Aria's drop button for keyboard and screen-reader paste comes first.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(component.getByRole("button", { name: /Choose files/ })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(component.getByRole("button", { name: "Remove squonk-at-dusk.jpg" })).toBeFocused();
});

test("The drop target is named for keyboard and screen-reader paste", async ({ mount }) => {
  const component = await mount(
    <div>
      <FileDropZone label="Evidence" />
      <FileDropZone aria-label="Attachments" multiple />
    </div>
  );
  await expect(component.getByRole("button", { name: "Paste or drop a file into Evidence" })).toHaveCount(1);
  await expect(component.getByRole("button", { name: "Paste or drop files into Attachments" })).toHaveCount(1);
});

test("An error describes the button and is announced", async ({ mount }) => {
  const component = await mount(<FileDropZone label="Evidence" helperText="Up to 10 MB" error="Add a photo" />);
  await expect(component.getByRole("button", { name: /Choose a file/ })).toHaveAccessibleDescription("Add a photo");
  await expect(component.getByText("Add a photo")).toHaveAttribute("aria-live", "polite");
});

test("A disabled zone can't open the picker or remove files", async ({ mount }) => {
  const component = await mount(<FileDropZoneWithSamples label="Evidence" disabled samples={["photo"]} />);
  await expect(component.getByRole("button", { name: /Choose a file/ })).toBeDisabled();
  await expect(component.getByRole("button", { name: /^Remove/ })).toBeDisabled();
});

test("A form submits the files held under the name", async ({ mount }) => {
  const component = await mount(
    <form encType="multipart/form-data">
      <FileDropZoneWithSamples label="Evidence" name="evidence" multiple samples={["photo", "notes"]} />
    </form>
  );
  const names = await component.evaluate((form) => new FormData(form as HTMLFormElement).getAll("evidence").map((f) => (f as File).name));
  expect(names).toEqual(["squonk-at-dusk.jpg", "field-notes.pdf"]);
});
