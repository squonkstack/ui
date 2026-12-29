import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { Attachment, AttachmentGroup } from "./attachment";

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 22"><rect width="32" height="22" fill="#2a6f4e"/></svg>')}`;

for (const mode of ["light", "dark"] as const) {
  test(`Renders each kind of attachment and its states (${mode})`, { tag: "@visual" }, async ({ mount }) => {
    const component = await mount(
      <SquonkThemeProvider mode={mode}>
        <div style={{ inlineSize: 420, padding: 8 }}>
          <AttachmentGroup label="Files">
            <Attachment name="Trip notes.pdf" detail="840 KB" onOpen={() => {}} />
            <Attachment variant="card" name="Lake.jpg" detail="2.4 MB" preview={PICTURE} onRemove={() => {}} />
            <Attachment variant="card" name="Hut.jpg" progress={0.4} onRemove={() => {}} />
            <Attachment variant="card" name="Whole trip.mp4" error="Larger than 20 MB" onRetry={() => {}} onRemove={() => {}} />
            <Attachment variant="picture" name="The lake" preview={PICTURE} />
          </AttachmentGroup>
        </div>
      </SquonkThemeProvider>
    );
    await expect(component.getByRole("img", { name: "The lake" })).toBeVisible();
    await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  });
}

test("A file opens as a button or a link, and is plain without either", async ({ mount }) => {
  let opened = 0;
  const component = await mount(
    <AttachmentGroup label="Files">
      <Attachment name="a.pdf" onOpen={() => { opened++; }} />
      <Attachment name="b.pdf" href="#b" />
      <Attachment name="c.pdf" />
    </AttachmentGroup>
  );
  await expect(component.getByRole("listitem")).toHaveCount(3);
  await component.getByRole("button", { name: "a.pdf" }).click();
  await expect.poll(() => opened).toBe(1);
  await expect(component.getByRole("link", { name: "b.pdf" })).toHaveAttribute("href", "#b");
  await expect(component.getByRole("button")).toHaveCount(1);
});

test("An upload reports how far it is, and a failure says why and can be tried again", async ({ mount }) => {
  let again = 0;
  let removed = 0;
  const component = await mount(
    <AttachmentGroup label="Files to send">
      <Attachment variant="card" name="Hut.jpg" progress={0.4} />
      <Attachment variant="card" name="Trip.mp4" error="Larger than 20 MB" onRetry={() => { again++; }} onRemove={() => { removed++; }} />
    </AttachmentGroup>
  );
  await expect(component.getByRole("progressbar", { name: "Adding Hut.jpg" })).toHaveAttribute("aria-valuenow", "40");
  await expect(component.getByRole("alert")).toHaveText("Larger than 20 MB");
  await component.getByRole("button", { name: "Try Trip.mp4 again" }).click();
  await component.getByRole("button", { name: "Remove Trip.mp4" }).click();
  await expect.poll(() => [again, removed]).toEqual([1, 1]);
  await expect(component.getByRole("progressbar")).toHaveCount(1);
});

test("A long name is cut short and stays inside a narrow space", async ({ mount }) => {
  const component = await mount(
    <div style={{ inlineSize: 180 }}><Attachment name={`${"a very long name ".repeat(6)}.pdf`} detail="1 KB" onOpen={() => {}} /></div>
  );
  const box = await component.getByRole("button").evaluate((el) => el.getBoundingClientRect().width);
  expect(box).toBeLessThanOrEqual(180);
});
