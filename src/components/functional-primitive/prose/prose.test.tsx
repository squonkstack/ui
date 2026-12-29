import { expect, test } from "@playwright/experimental-ct-react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { Text } from "../text/text";
import { Prose } from "./prose";

const writing = (
  <>
    <h1>A weekend at the hut</h1>
    <p>We left on Friday and <a href="#map">walked in</a> by <strong>torchlight</strong>.</p>
    <ul><li>Firewood</li><li>The <code>blue</code> key</li></ul>
    <blockquote><p>Leave it as you would like to find it.</p></blockquote>
    <table><thead><tr><th>Day</th><th>Weather</th></tr></thead><tbody><tr><td>Saturday</td><td>Fine</td></tr></tbody></table>
    <pre><code>hut --open</code></pre>
    <p>Booked.</p>
  </>
);

for (const mode of ["light", "dark"] as const) {
  for (const density of ["article", "message"] as const) {
    test(`Renders ${density} writing (${mode})`, { tag: "@visual" }, async ({ mount }) => {
      const component = await mount(
        <SquonkThemeProvider mode={mode}><Prose density={density} style={{ inlineSize: 420, background: "var(--squonk-roles-color-page)" }}>{writing}</Prose></SquonkThemeProvider>
      );
      await expect(await component.screenshot()).toMatchSnapshot();
    });
  }
}

test("A message is tighter than an article, and neither has a margin of its own", async ({ mount, page }) => {
  await mount(
    <div>
      <Prose density="article" data-testid="article">{writing}</Prose>
      <Prose density="message" data-testid="message">{writing}</Prose>
    </div>
  );
  const size = (id: string) => page.getByTestId(id).evaluate((el) => {
    const first = el.firstElementChild!.getBoundingClientRect();
    const last = el.lastElementChild!.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { tall: box.height, over: first.top - box.top, under: box.bottom - last.bottom, heading: parseFloat(getComputedStyle(el.querySelector("h1")!).fontSize) };
  });
  const article = await size("article");
  const message = await size("message");
  expect(message.tall).toBeLessThan(article.tall);
  expect(message.heading).toBeLessThan(article.heading);
  for (const { over, under } of [article, message]) {
    expect(over).toBeLessThan(6);
    expect(under).toBeLessThan(6);
  }
});

test("Wide code and tables scroll by themselves and long words fold", async ({ mount }) => {
  const component = await mount(
    <Prose density="message" style={{ inlineSize: 240 }}>
      <p>{"x".repeat(200)}</p>
      <pre><code>{"y".repeat(200)}</code></pre>
    </Prose>
  );
  expect(await component.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("It renders as the element asked for and leaves library components alone", async ({ mount, page }) => {
  await mount(<div><Prose as="section" aria-label="Notes"><Text tone="secondary">A part of the library</Text></Prose><Text tone="secondary">The same outside</Text></div>);
  await expect(page.getByRole("region", { name: "Notes" })).toBeVisible();
  const look = (text: string) => page.getByText(text).evaluate((el) => { const s = getComputedStyle(el); return [s.color, s.fontSize]; });
  expect(await look("A part of the library")).toEqual(await look("The same outside"));
});
