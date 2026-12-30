import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { ConversationHarness, MessageListHarness } from "./message-list.harness";

type Page = import("playwright").Page;
const log = (page: Page) => page.getByRole("log", { name: "Conversation with Aroha" });
const fromEnd = (page: Page) => log(page).evaluate((el) => Math.round(el.scrollHeight - el.scrollTop - el.clientHeight));
const topOf = (page: Page, text: string) => page.getByText(text, { exact: true }).evaluate((el) => Math.round(el.getBoundingClientRect().top));
const scrollUp = (page: Page, by: number) => log(page).evaluate((el, dy) => { el.scrollTop -= dy; }, by);

for (const mode of ["light", "dark"] as const) {
  test(`Renders a conversation the reader has gone up in (${mode})`, { tag: "@visual" }, async ({ mount, page }) => {
    const component = await mount(<SquonkThemeProvider mode={mode}><MessageListHarness /></SquonkThemeProvider>);
    await scrollUp(page, 300);
    await expect(page.getByRole("button", { name: "Latest" })).toBeVisible();
    await expect(await component.screenshot({ animations: "disabled" })).toMatchSnapshot();
  });
}

test("It opens at the newest message and stays there as more arrive", async ({ mount, page }) => {
  await mount(<MessageListHarness />);
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Receive" }).click();
  await expect(page.getByText("Message 30", { exact: true })).toBeInViewport();
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: /new|Latest/ })).toHaveCount(0);
});

test("Someone reading higher up isn't moved, and the button counts what is new", async ({ mount, page }) => {
  const changes: boolean[] = [];
  await mount(<MessageListHarness onAtEndChange={(atEnd) => { changes.push(atEnd); }} />);
  await scrollUp(page, 600);
  await expect(page.getByRole("button", { name: "Latest" })).toBeVisible();
  const before = await topOf(page, "Message 20");
  await page.getByRole("button", { name: "Receive" }).click();
  await page.getByRole("button", { name: "Receive" }).click();
  await expect(page.getByRole("button", { name: "2 new" })).toBeVisible();
  expect(await topOf(page, "Message 20")).toBe(before);
  await page.getByRole("button", { name: "2 new" }).click();
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: /new|Latest/ })).toHaveCount(0);
  await expect.poll(() => changes).toEqual([false, true]);
});

test("Sending goes to the end from anywhere", async ({ mount, page }) => {
  await mount(<MessageListHarness />);
  await scrollUp(page, 600);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Message 30", { exact: true })).toBeInViewport();
});

test("Earlier messages load above without moving the reader, and stop when there are none", async ({ mount, page }) => {
  await mount(<MessageListHarness earlier={2} />);
  await expect(page.getByLabel("Asked")).toHaveText("0");
  await log(page).evaluate((el) => { el.scrollTop = 200; });
  const before = await topOf(page, "Message 4");
  await expect(page.getByText("Message -10", { exact: true })).toBeAttached();
  await expect.poll(async () => Math.abs(await topOf(page, "Message 4") - before)).toBeLessThanOrEqual(1);
  await log(page).evaluate((el) => { el.scrollTop = 0; });
  await expect(page.getByText("Message -20", { exact: true })).toBeAttached();
  await expect(page.getByLabel("Asked")).toHaveText("2");
  await expect(page.getByRole("button", { name: "Show earlier messages" })).toHaveCount(0);
});

test("New messages are announced, and earlier ones are not", async ({ mount, page }) => {
  await mount(<MessageListHarness earlier={1} />);
  await expect(log(page)).toHaveAttribute("aria-live", "polite");
  await log(page).evaluate((el) => { el.scrollTop = 0; });
  await expect(log(page)).toHaveAttribute("aria-live", "off");
  await expect(page.getByText("Message -10", { exact: true })).toBeAttached();
  await expect(log(page)).toHaveAttribute("aria-live", "polite");
});

test("With no messages it shows the empty state, then the first message", async ({ mount, page }) => {
  await mount(<MessageListHarness count={0} />);
  await expect(page.getByText("Say hello to Aroha")).toBeVisible();
  await page.getByRole("button", { name: "Receive" }).click();
  await expect(page.getByText("Message 0", { exact: true })).toBeVisible();
  await expect(page.getByText("Say hello to Aroha")).toHaveCount(0);
});

test("The list can be reached and scrolled from the keyboard", async ({ mount, page }) => {
  await mount(<MessageListHarness />);
  await page.keyboard.press("Tab");
  await expect(log(page)).toBeFocused();
  await page.keyboard.press("PageUp");
  await expect.poll(() => fromEnd(page)).toBeGreaterThan(80);
});

test("Going up isn't undone by an answer that keeps growing", async ({ mount, page }) => {
  await mount(<MessageListHarness />);
  // A scroll starts with small steps, and the answer grows between every two of them.
  await log(page).evaluate(async (el) => {
    const answer = [...el.querySelectorAll("[data-message]")].at(-1)!.appendChild(document.createElement("div"));
    const frame = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
    for (let i = 1; i <= 12; i++) {
      el.scrollTop -= 15;
      await frame();
      answer.style.height = `${i}px`;
      await frame();
    }
  });
  expect(await fromEnd(page)).toBeGreaterThan(150);
  await expect(page.getByRole("button", { name: "Latest" })).toBeVisible();
});

test("Near the end the list follows again once the reader stops", async ({ mount, page }) => {
  await mount(<MessageListHarness />);
  await log(page).evaluate(async (el) => {
    el.scrollTop -= 20;
    await new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
    ([...el.querySelectorAll("[data-message]")].at(-1) as HTMLElement).style.paddingBlockEnd = "30px";
  });
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
});

test("A list that began empty still follows a message that grows", async ({ mount, page }) => {
  await mount(<MessageListHarness count={0} />);
  await page.getByRole("button", { name: "Receive" }).click();
  // As a picture does when it loads: nothing is drawn again, only the size changes.
  await page.getByText("Message 0", { exact: true }).evaluate((el) => { el.style.minBlockSize = "900px"; });
  await expect.poll(() => log(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(400);
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
});

test("A list that began empty still asks for earlier messages", async ({ mount, page }) => {
  await mount(<MessageListHarness count={0} earlier={1} />);
  await page.getByRole("button", { name: "Receive" }).click();
  await expect(page.getByLabel("Asked")).toHaveText("1");
  await expect(page.getByText("Message -1", { exact: true })).toBeVisible();
});

/** Notes, after each frame is drawn, how far the list is from its end. Returns the furthest it got. */
async function furthestFromEnd(page: Page, act: () => Promise<void>) {
  await log(page).evaluate((el) => {
    const seen: number[] = [];
    (window as unknown as { seen: number[] | null }).seen = seen;
    const look = () => {
      if ((window as unknown as { seen: number[] | null }).seen !== seen) return;
      requestAnimationFrame(() => setTimeout(() => {
        seen.push(el.scrollHeight - el.scrollTop - el.clientHeight);
        look();
      }));
    };
    look();
  });
  await act();
  // Long enough to see a late return to the end as well.
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const { seen } = window as unknown as { seen: number[] };
    (window as unknown as { seen: number[] | null }).seen = null;
    return seen.length > 5 ? Math.max(...seen) : NaN;
  });
}

test("The conversation holds still while a message of several lines is typed", async ({ mount, page }) => {
  await mount(<ConversationHarness draft={"one\ntwo\nthree\nfour "} />);
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
  const box = page.getByRole("textbox", { name: "Message Aroha" });
  await box.focus();
  await page.keyboard.press("ControlOrMeta+End");
  const furthest = await furthestFromEnd(page, () => page.keyboard.type("twenty letters typed", { delay: 25 }));
  expect(await box.inputValue()).toContain("twenty letters typed");
  expect(furthest).toBeLessThanOrEqual(1);
});

test("A message of several lines is at the end as soon as it is sent", async ({ mount, page }) => {
  await mount(<ConversationHarness draft={"one\ntwo\nthree\nfour"} />);
  await expect.poll(() => fromEnd(page)).toBeLessThanOrEqual(1);
  await page.getByRole("textbox", { name: "Message Aroha" }).focus();
  const furthest = await furthestFromEnd(page, () => page.keyboard.press("Enter"));
  await expect(log(page).getByText("four")).toBeInViewport();
  expect(furthest).toBeLessThanOrEqual(1);
});
