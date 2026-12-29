import { expect, test } from "@playwright/experimental-ct-react";
import Color from "color";
import { ConversationNavListHarness, NavListHarness, TonedNavListHarness } from "./nav-list.harness";

for (const mode of ["light", "dark"] as const) {
  test(`NavList marks the current page (${mode})`, async ({ mount }) => {
    const component = await mount(<NavListHarness mode={mode} />);
    await expect(component).toHaveScreenshot(`nav-list-${mode}.png`);
  });
}

for (const indicatorStyle of ["fill", "underline", "ring", "quiet"] as const) {
  test(`NavList in the ${indicatorStyle} indicator style, with one item hovered`, async ({ mount, page }) => {
    const component = await mount(<NavListHarness indicatorStyle={indicatorStyle} />);
    await page.getByRole("link", { name: /Sightings/ }).hover();
    await expect(component).toHaveScreenshot(`nav-list-${indicatorStyle}.png`, { animations: "disabled" });
  });
}

test("The navigation is named, and only the current page has aria-current", async ({ mount, page }) => {
  await mount(<NavListHarness />);
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link")).toHaveCount(3);
  await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
});

test("A ring stands off the fill by its gap, without changing the item's size", async ({ mount, page }) => {
  await mount(<NavListHarness indicatorStyle="ring" />);
  const current = page.getByRole("link", { name: "Overview" });
  const other = page.getByRole("link", { name: "Payments" });
  const [a, b] = await Promise.all([current.boundingBox(), other.boundingBox()]);
  expect(a?.height).toBeCloseTo(b!.height, 2);
  const shadow = await current.evaluate((el) => getComputedStyle(el).boxShadow);
  // Browsers report the colour first: "rgb(…) 0px 0px 0px 2px inset".
  expect(shadow).toMatch(/0px 0px 0px 2px inset/);
  const margin = await current.locator(":scope > span").evaluate((el) => getComputedStyle(el).marginTop);
  expect(margin).toBe("4px");
});

test("Keyboard: Tab reaches each link, and choosing one reports its id", async ({ mount, page }) => {
  const chosen: string[] = [];
  await mount(<NavListHarness onNavigate={(id) => chosen.push(id)} />);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Overview" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /Sightings/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => chosen).toEqual(["sightings"]);
});

for (const mode of ["light", "dark"] as const) {
  test(`The tint indicator style fills the current page with the primary tint and draws no mark (${mode})`, async ({ mount, page }) => {
    const component = await mount(<NavListHarness mode={mode} indicatorStyle="tint" />);
    const current = page.getByRole("link", { name: "Overview" });
    const other = page.getByRole("link", { name: "Payments" });
    const token = (name: string) => component.evaluate((el, n) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${n})`;
      el.appendChild(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, name);
    const fill = await current.locator(":scope > span").evaluate((el) => getComputedStyle(el).backgroundColor);
    const text = await current.evaluate((el) => getComputedStyle(el).color);
    expect(fill).toBe(await token("--squonk-colors-tone-primary-subtle"));
    expect(text).toBe(await token("--squonk-colors-tone-primary-on-subtle"));
    // No bar, underline or ring: every inset stroke is zero wide.
    const shadow = await current.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).not.toMatch(/[1-9]\d*px/);
    const [a, b] = await Promise.all([current.boundingBox(), other.boundingBox()]);
    expect(a?.height).toBeCloseTo(b!.height, 2);
    const radius = await current.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(radius).toBe(await other.evaluate((el) => getComputedStyle(el).borderTopLeftRadius));
  });
}

/** A computed colour, which a browser may give as `rgb()`, `rgba()` or `color(srgb r g b / a)`. */
function parsed(value: string) {
  const srgb = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(value);
  if (!srgb) return Color(value);
  const [r, g, b] = srgb.slice(1, 4).map((part) => Math.round(Number(part) * 255));
  return Color.rgb(r, g, b).alpha(srgb[4] === undefined ? 1 : Number(srgb[4]));
}

for (const mode of ["light", "dark"] as const) {
  test(`A toned item is tinted at rest, washed when current, and keeps its label readable (${mode})`, async ({ mount, page }) => {
    await mount(<TonedNavListHarness mode={mode} />);
    const look = (name: string | RegExp) =>
      page.getByRole("link", { name }).evaluate((el) => {
        const fill = el.querySelector(":scope > span")!;
        return { fill: getComputedStyle(fill).backgroundColor, text: getComputedStyle(el).color };
      });
    const page_ = await page.getByRole("navigation", { name: "Chats" }).evaluate((el) => getComputedStyle(el.parentElement!).backgroundColor);
    const current = await look("Ann");
    const rest = await look(/^Kitchen/);
    const plain = await look("Plain");
    // The plain item has no fill; the toned ones do, and the current one's is stronger than a resting one's.
    expect(parsed(plain.fill).alpha()).toBe(0);
    expect(parsed(rest.fill).alpha()).toBeGreaterThan(0);
    expect(parsed(rest.fill).alpha()).toBeLessThan(1);
    expect(parsed(current.fill).alpha()).toBe(1);
    expect(parsed(current.text).contrast(parsed(current.fill))).toBeGreaterThanOrEqual(4.5);
    // The current item's label is never fainter than the rest.
    expect(current.text).toBe(rest.text);
    // At rest the tint lies over the page colour: the label still reads on the two mixed.
    const mixed = parsed(rest.fill).alpha(1).mix(parsed(page_), 1 - parsed(rest.fill).alpha());
    expect(parsed(rest.text).contrast(mixed)).toBeGreaterThanOrEqual(4.5);
    // Two tones are two colours.
    expect((await look(/^Coding/)).fill).not.toBe(rest.fill);
  });
}

test("A status is drawn round the row, never written on it, and said in words to assistive technology", async ({ mount, page }) => {
  await mount(<TonedNavListHarness />);
  const working = page.getByRole("link", { name: /^Coding ?, working$/ });
  const waiting = page.getByRole("link", { name: /^Kitchen ?, needs your input on 1 thing$/ });
  await expect(working).toHaveClass(/orbit/);
  await expect(waiting).not.toHaveClass(/orbit/);
  // The picture and the count are decoration here: the name is the label and the status in words.
  await expect(page.getByRole("link", { name: "Ann", exact: true })).toHaveCount(1);
  const edge = await waiting.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset), animation: s.animationName };
  });
  // A still edge just inside the item, so the item keeps its size.
  expect(edge.style).toBe("solid");
  expect(edge.width).toBeGreaterThan(1);
  expect(edge.offset).toBe(-edge.width);
  expect(edge.animation).toBe("none");
  const [a, b] = await Promise.all([waiting.boundingBox(), page.getByRole("link", { name: "Ann", exact: true }).boundingBox()]);
  expect(a!.height).toBeCloseTo(b!.height, 1);
  // The words of the status take no room on the row.
  const spoken = await waiting.getByText(", needs your input on 1 thing").boundingBox();
  expect(spoken!.width).toBeLessThanOrEqual(1);
});

test("Keyboard focus shows the focus ring on an item that waits for the person", async ({ mount, page }) => {
  await mount(<TonedNavListHarness />);
  const waiting = page.getByRole("link", { name: /^Kitchen/ });
  const resting = await waiting.evaluate((el) => getComputedStyle(el).outlineColor);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(waiting).toBeFocused();
  const focused = await waiting.evaluate((el) => ({ color: getComputedStyle(el).outlineColor, offset: parseFloat(getComputedStyle(el).outlineOffset) }));
  expect(focused.color).not.toBe(resting);
  expect(focused.offset).toBeGreaterThanOrEqual(0);
});

for (const mode of ["light", "dark"] as const) {
  test(`Items with a second line and a menu, one pointed at (${mode})`, async ({ mount, page }) => {
    const component = await mount(<ConversationNavListHarness mode={mode} />);
    await page.getByRole("link", { name: "Hut" }).hover();
    await expect(component).toHaveScreenshot(`nav-list-conversations-${mode}.png`, { animations: "disabled" });
  });
}

test("An item's action sits beside the link, opens its own menu and doesn't follow the link", async ({ mount, page }) => {
  await mount(<ConversationNavListHarness />);
  const url = page.url();
  await page.getByRole("link", { name: "Hut" }).hover();
  await page.getByRole("button", { name: "More for Hut" }).click();
  await expect(page.getByRole("menuitem", { name: "Rename Hut" })).toBeVisible();
  expect(page.url()).toBe(url);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "More for Hut" })).toBeFocused();
  // Every row carries its id, for a menu over the whole list.
  await expect(page.locator("[data-item]")).toHaveCount(3);
});

test("The end of a row makes way for its action and comes back", async ({ mount, page }) => {
  test.skip(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), "a touch screen shows the action all the time");
  await mount(<ConversationNavListHarness />);
  const row = page.locator('[data-item="hut"]');
  const seen = (text: string) => row.getByText(text, { exact: true }).evaluate((el) => { let shown = 1; for (let at: Element | null = el; at; at = at.parentElement) shown *= Number(getComputedStyle(at).opacity) * (getComputedStyle(at).visibility === "hidden" ? 0 : 1); return shown; });
  await page.mouse.move(1, 1);
  expect(await seen("1h")).toBe(1);
  await page.getByRole("link", { name: "Hut" }).hover();
  await expect.poll(() => seen("1h")).toBe(0);
});

test("Rows are closer together in a compact Presentation, and a long second line stays on one line", async ({ mount, page }) => {
  test.skip(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), "touch rows keep a finger's height");
  const component = await mount(<ConversationNavListHarness register="default" />);
  const height = (name: string) => page.getByRole("link", { name }).evaluate((el) => el.getBoundingClientRect().height);
  const roomy = await height("Firewood");
  expect(await height("Hut")).toBe(await height("Trip"));
  await component.update(<ConversationNavListHarness register="compact" />);
  await expect.poll(() => height("Firewood")).toBeLessThan(roomy);
});

test("An item's editor takes its row's place", async ({ mount, page }) => {
  await mount(<ConversationNavListHarness editing />);
  const nav = page.getByRole("navigation", { name: "Conversations" });
  await expect(nav.getByRole("listitem")).toHaveCount(3);
  await expect(nav.getByRole("link")).toHaveCount(2);
  await expect(nav.getByRole("textbox", { name: "Name" })).toHaveValue("Firewood");
});
