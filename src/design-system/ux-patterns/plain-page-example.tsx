// The live example for the Pages without React page: a whole document of plain
// HTML in a frame, with nothing on it but the plain stylesheet.
import React from "react";
import { plainCss } from "../../theme/plain-css";

export const PLAIN_PAGE_BODY = `
<main class="squonk-page">
  <p class="squonk-eyebrow">Squonk Society</p>
  <h1>Join the spring survey</h1>
  <p>Two evenings by the marsh, counting what you see. Read
    <a href="#what">what to bring</a> first.</p>
  <p class="squonk-notice" role="status">Places for the first evening have gone.</p>
  <form class="squonk-card">
    <div class="squonk-field">
      <label for="name">Your name</label>
      <input id="name" type="text" autocomplete="name">
    </div>
    <div class="squonk-field">
      <label for="evening">Evening</label>
      <select id="evening"><option>Friday</option><option>Saturday</option></select>
    </div>
    <div class="squonk-actions">
      <button type="submit">Join</button>
      <a class="squonk-button" data-variant="secondary" href="#more">Find out more</a>
    </div>
  </form>
  <h2 id="what">What to bring</h2>
  <ul><li>A torch with a red filter</li><li>Something warm</li></ul>
  <table>
    <caption>Last spring</caption>
    <thead><tr><th>Evening</th><th>Seen</th></tr></thead>
    <tbody><tr><td>Friday</td><td>12</td></tr><tr><td>Saturday</td><td>9</td></tr></tbody>
  </table>
</main>`;

export const plainPage = (css: string, mode?: "light" | "dark") =>
  `<!doctype html><html lang="en"${mode ? ` data-mode="${mode}"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Join the spring survey</title><style>${css}</style></head><body>${PLAIN_PAGE_BODY}</body></html>`;

/** The page in light and in dark, side by side where there's room. */
export function PlainPageExample() {
  const css = React.useMemo(() => plainCss(), []);
  return (
    <div style={{ display: "grid", gap: 16, marginBlockEnd: 32, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
      {(["light", "dark"] as const).map((mode) => (
        <iframe key={mode} title={`The page in ${mode} mode`} srcDoc={plainPage(css, mode)} style={{ width: "100%", height: 800, border: 0, borderRadius: 12 }} />
      ))}
    </div>
  );
}
