import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { MessageComposerHarness } from "./message-composer.harness";

type Page = import("playwright").Page;
const box = (page: Page) => page.getByRole("textbox", { name: "Message Aroha" });
const send = (page: Page) => page.getByRole("button", { name: "Send" });
const isTouch = (page: Page) => page.evaluate(() => matchMedia("(pointer: coarse)").matches);

for (const mode of ["light", "dark"] as const) {
  test(`Renders the composer empty, and full (${mode})`, { tag: "@visual" }, async ({ mount }) => {
    const component = await mount(
      <SquonkThemeProvider mode={mode}>
        <div>
          <MessageComposerHarness talk />
          <MessageComposerHarness initial={"Two lines\nof words"} files={["hut.pdf", "lake.jpg"]} onStop={() => {}} error="That didn't send." />
          <MessageComposerHarness disabled />
        </div>
      </SquonkThemeProvider>
    );
    await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  });
}

test("Enter sends, Shift+Enter starts a new line, and nothing sends an empty box", async ({ mount, page }) => {
  const sent: string[] = [];
  await mount(<MessageComposerHarness sendOnEnter="always" onSent={(text) => { sent.push(text); }} />);
  await box(page).focus();
  await page.keyboard.press("Enter");
  await expect(send(page)).toBeDisabled();
  await page.keyboard.type("one");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("two");
  await expect(box(page)).toHaveValue("one\ntwo");
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveValue("");
  await expect.poll(() => sent).toEqual(["one\ntwo"]);
  await expect(box(page)).toBeFocused();
});

test("On a touch keyboard Enter is a new line and the button sends", async ({ mount, page }) => {
  test.skip(!(await isTouch(page)), "needs a touch screen");
  const sent: string[] = [];
  await mount(<MessageComposerHarness onSent={(text) => { sent.push(text); }} />);
  await box(page).fill("one");
  await box(page).press("Enter");
  await expect(box(page)).toHaveValue("one\n");
  await send(page).tap();
  await expect.poll(() => sent).toEqual(["one\n"]);
});

test("Enter that picks a word while composing doesn't send", async ({ mount, page }) => {
  const sent: string[] = [];
  await mount(<MessageComposerHarness initial="こん" sendOnEnter="always" onSent={(text) => { sent.push(text); }} />);
  await box(page).dispatchEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true });
  await expect(box(page)).toHaveValue("こん");
  expect(sent).toEqual([]);
});

test("A blocked message says why once someone tries, and keeps the words", async ({ mount, page }) => {
  const sent: string[] = [];
  await mount(<MessageComposerHarness initial="hello" blocked="Send when the photo is in" onSent={(text) => { sent.push(text); }} />);
  await expect(page.getByText("Send when the photo is in")).toHaveCount(0);
  await send(page).click();
  await expect(page.getByRole("status")).toHaveText("Send when the photo is in");
  await expect(box(page)).toHaveValue("hello");
  expect(sent).toEqual([]);
});

test("Files can be chosen or pasted, sent without words, and taken out", async ({ mount, page }) => {
  await mount(<MessageComposerHarness />);
  await expect(send(page)).toBeDisabled();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach files" }).click();
  await (await chooser).setFiles({ name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByRole("listitem")).toHaveText([/note\.txt/]);
  await expect(send(page)).toBeEnabled();
  await box(page).evaluate((el) => {
    const data = new DataTransfer();
    data.items.add(new File(["x"], "pasted.png", { type: "image/png" }));
    // Firefox drops the data given to a script-made ClipboardEvent, so put it on the event itself.
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    el.dispatchEvent(event);
  });
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Remove note.txt" }).click();
  await expect(page.getByRole("listitem")).toHaveText([/pasted\.png/]);
});

test("Pasted words that also carry a picture stay words", async ({ mount, page }) => {
  await mount(<MessageComposerHarness />);
  const prevented = await box(page).evaluate((el) => {
    const data = new DataTransfer();
    data.setData("text/plain", "a cell");
    data.items.add(new File(["x"], "cells.png", { type: "image/png" }));
    // Firefox drops the data given to a script-made ClipboardEvent, so put it on the event itself.
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(page.getByRole("listitem")).toHaveCount(0);
});

test("The idle action holds the send button's place until there is something to send", async ({ mount, page }) => {
  await mount(<MessageComposerHarness talk />);
  await expect(page.getByRole("button", { name: "Talk" })).toBeVisible();
  await expect(send(page)).toHaveCount(0);
  await box(page).fill("hi");
  await expect(page.getByRole("button", { name: "Talk" })).toHaveCount(0);
  await expect(send(page)).toBeEnabled();
});

test("Work under way can be stopped while writing on", async ({ mount, page }) => {
  let stopped = 0;
  await mount(<MessageComposerHarness onStop={() => { stopped++; }} />);
  await box(page).fill("next");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect.poll(() => stopped).toBe(1);
  await expect(box(page)).toHaveValue("next");
});

test("The box grows with the words up to a limit, then scrolls", async ({ mount, page }) => {
  await mount(<MessageComposerHarness />);
  const tall = () => box(page).evaluate((el) => el.getBoundingClientRect().height);
  const one = await tall();
  await box(page).fill("a\nb\nc");
  const three = await tall();
  expect(three).toBeGreaterThan(one);
  await box(page).fill(Array.from({ length: 60 }, (_, i) => `line ${i}`).join("\n"));
  expect(await tall()).toBeLessThan(400);
  expect(await box(page).evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await box(page).fill("");
  expect(await tall()).toBe(one);
});

test("An error is announced, and the last characters are counted", async ({ mount, page }) => {
  await mount(<MessageComposerHarness initial={"a".repeat(95)} maxLength={100} error="That didn't send." />);
  await expect(page.getByRole("alert")).toHaveText("That didn't send.");
  await expect(page.getByText("5", { exact: true })).toBeVisible();
  await expect(box(page)).toHaveAccessibleDescription(/5 characters left/);
});

test("The box fits again when its width changes", async ({ mount, page }) => {
  // Short enough to stay under the box's height limit on a phone.
  const component = await mount(<MessageComposerHarness initial="Bring the long rope and the small stove, and the map of the hut." />);
  // The theme's font is here, and the box has been fitted to it.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
  });
  const tall = () => box(page).evaluate((el) => el.getBoundingClientRect().height);
  const fits = () => box(page).evaluate((el) => el.scrollHeight <= el.clientHeight + 1);
  const width = (to: string) => component.evaluate((el, value) => { (el as HTMLElement).style.inlineSize = value; }, to);
  await expect.poll(fits).toBe(true);
  const wide = await tall();
  await width("240px");
  await expect.poll(tall).toBeGreaterThan(wide);
  await expect.poll(fits).toBe(true);
  await width("420px");
  await expect.poll(tall).toBe(wide);
});

test("The box fits again when its font arrives late", async ({ mount, page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\.woff2/, async (route) => { await held; await route.continue(); });
  await mount(<MessageComposerHarness />);
  // Narrow letters take over twice the room in any monospaced stand-in, so the
  // words need more lines until the font is here, whichever one the machine has.
  await page.addStyleTag({ content: 'textarea { font-family: "Inter Variable", monospace !important; }' });
  await box(page).fill("ill will till ".repeat(10));
  const tall = () => box(page).evaluate((el) => el.getBoundingClientRect().height);
  const before = await tall();
  release();
  await expect.poll(tall).toBeLessThan(before);
});
