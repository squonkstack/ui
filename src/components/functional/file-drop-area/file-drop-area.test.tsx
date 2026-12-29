import { expect, test } from "@playwright/experimental-ct-react";
import { FileDropArea } from "./file-drop-area";

type Locator = ReturnType<import("playwright").Page["locator"]>;

/** Sends a drag of files (or of words) to an element, as the browser does. */
const drag = (to: Locator, types: string[], names: string[] = ["note.txt"]) => to.evaluate((el, [kinds, files]) => {
  const data = new DataTransfer();
  if (files.length) for (const name of files) data.items.add(new File(["hello"], name, { type: "text/plain" }));
  else data.setData("text/plain", "words");
  return kinds.map((kind) => {
    const event = new DragEvent(kind, { bubbles: true, cancelable: true, dataTransfer: data });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  });
}, [types, names] as const);

test("Files over it say what a drop does, and a drop hands them over", async ({ mount, page }) => {
  const names: string[] = [];
  const component = await mount(
    <div style={{ inlineSize: 320 }}><FileDropArea onFiles={(files) => { names.push(`${files.length} files`); }}><p>Trip notes</p><p>Second</p></FileDropArea></div>
  );
  await expect(page.getByText("Drop to attach")).toHaveCount(0);
  // Over one child and on to the next: it must not flicker off.
  await drag(page.getByText("Trip notes"), ["dragenter", "dragover"]);
  await drag(page.getByText("Second"), ["dragenter"]);
  await drag(page.getByText("Trip notes"), ["dragleave"]);
  await expect(page.getByText("Drop to attach")).toBeVisible();
  await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  await drag(page.getByText("Second"), ["drop"], ["a.txt", "b.txt"]);
  await expect(page.getByText("Drop to attach")).toHaveCount(0);
  await expect.poll(() => names).toEqual(["2 files"]);
});

test("Words dragged over it are left alone", async ({ mount, page }) => {
  await mount(<FileDropArea onFiles={() => {}}><p>Trip notes</p></FileDropArea>);
  expect(await drag(page.getByText("Trip notes"), ["dragenter", "dragover", "drop"], [])).toEqual([false, false, false]);
  await expect(page.getByText("Drop to attach")).toHaveCount(0);
});

test("A file dropped beside it doesn't take the browser away from the page", async ({ mount, page }) => {
  let files = 0;
  await mount(<div><FileDropArea onFiles={() => { files++; }}><p>Trip notes</p></FileDropArea><p>Beside</p></div>);
  expect(await drag(page.getByText("Beside"), ["dragover", "drop"])).toEqual([true, true]);
  expect(files).toBe(0);
});

test("Off, it takes nothing", async ({ mount, page }) => {
  let files = 0;
  await mount(<FileDropArea disabled onFiles={() => { files++; }}><p>Trip notes</p></FileDropArea>);
  await drag(page.getByText("Trip notes"), ["dragenter", "drop"]);
  await expect(page.getByText("Drop to attach")).toHaveCount(0);
  expect(files).toBe(0);
});
