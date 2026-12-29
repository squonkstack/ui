import { themeCssVariables } from "./theme-css-vars";
import {
  buildTheme,
  type AddedColorPrimitives,
  type ColorBindingsOverride,
  type PrimitivesOverride,
} from "./theme";
import type { RoleBindingsOverride } from "./purpose";

export interface PlainCssOptions {
  /** The app's own values, as given to `SquonkThemeProvider`. */
  primitives?: PrimitivesOverride;
  /** As given to `SquonkThemeProvider`. */
  colorBindings?: ColorBindingsOverride;
  /** As given to `SquonkThemeProvider`. */
  addedColorPrimitives?: AddedColorPrimitives;
  /** As given to `SquonkThemeProvider`. */
  roleBindings?: RoleBindingsOverride;
  /**
   * `auto` (default) follows the device's setting, and `data-mode="light"` or
   * `data-mode="dark"` on the `<html>` element overrides it. `light` and
   * `dark` write that one only.
   */
  mode?: "auto" | "light" | "dark";
  /**
   * `false` writes only the variables, for a page that lays itself out and
   * wants the colours and type. Defaults to `true`.
   */
  elements?: boolean;
}

/*
 * The rules have no cascade layers and use only what browsers from 2018 on
 * understand, because the pages that need them include a wall tablet that
 * stopped updating: no `gap` in a flex row, `inset`, `:is()`, `:where()`,
 * `clamp()` or `color-mix()`. `:focus-visible` is only ever used to take a
 * ring away, so a browser without it shows more rings, never none.
 */
const RULES = `
*, *::before, *::after { box-sizing: border-box; }

html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }

body {
  margin: 0;
  font-family: var(--squonk-roles-type-font);
  font-size: var(--squonk-roles-type-body);
  line-height: var(--squonk-roles-type-body-line-height);
  color: var(--squonk-components-page-text);
  background-color: var(--squonk-components-page-background);
  overflow-wrap: break-word;
}

[hidden] { display: none; }

/* Writing */

h1, h2, h3, h4, h5, h6 {
  margin: var(--squonk-components-prose-heading-gap) 0 var(--squonk-roles-space-grouped);
  font-family: var(--squonk-roles-type-heading-font);
  font-weight: var(--squonk-roles-type-strong);
  line-height: var(--squonk-roles-type-tight-line-height);
  color: var(--squonk-roles-color-heading);
  text-wrap: balance;
}
h1 { font-size: var(--squonk-components-prose-heading-size1); }
h2 { font-size: var(--squonk-components-prose-heading-size2); }
h3 { font-size: var(--squonk-components-prose-heading-size3); }
h4, h5, h6 { font-size: var(--squonk-components-prose-heading-size4); }
h1:first-child, h2:first-child, h3:first-child, h4:first-child { margin-top: 0; }

p, ul, ol, dl, pre, blockquote, table, figure, fieldset, details {
  margin: 0 0 var(--squonk-components-prose-gap);
}
p:last-child, ul:last-child, ol:last-child, dl:last-child, pre:last-child,
blockquote:last-child, table:last-child { margin-bottom: 0; }

strong, b, dt { font-weight: var(--squonk-roles-type-strong); }
small { font-size: var(--squonk-roles-type-small); }

a { color: var(--squonk-roles-color-link); text-decoration: underline; text-underline-offset: 0.15em; }

ul, ol { padding-left: 1.5em; }
[dir="rtl"] ul, [dir="rtl"] ol { padding-left: 0; padding-right: 1.5em; }
li + li { margin-top: var(--squonk-roles-space-related); }
li > ul, li > ol { margin: var(--squonk-roles-space-related) 0 0; }
dd { margin: 0 0 var(--squonk-roles-space-grouped); color: var(--squonk-roles-color-text-supporting); }

blockquote {
  padding: 0 var(--squonk-roles-space-separated);
  border-left: var(--squonk-components-prose-quote-rule) solid var(--squonk-roles-color-edge-strong);
  color: var(--squonk-roles-color-text-supporting);
}

hr {
  margin: var(--squonk-roles-space-distinct) 0;
  border: 0;
  border-top: var(--squonk-roles-border-width) solid var(--squonk-roles-color-divider);
}

img, video { max-width: 100%; height: auto; }

code, kbd, samp, pre { font-family: var(--squonk-roles-type-code-font); font-size: 0.875em; }
code, kbd, samp {
  padding: 0 0.3em;
  color: var(--squonk-roles-color-on-well);
  background-color: var(--squonk-roles-color-well);
  border-radius: var(--squonk-roles-radius-mark);
}
pre {
  padding: var(--squonk-roles-space-surface-inset);
  overflow-x: auto;
  color: var(--squonk-roles-color-on-well);
  background-color: var(--squonk-roles-color-well);
  border: var(--squonk-roles-border-width) solid var(--squonk-roles-color-outline);
  border-radius: var(--squonk-roles-radius-control-square);
}
pre code { padding: 0; font-size: inherit; background: none; }

table { width: 100%; border-collapse: collapse; font-size: var(--squonk-roles-type-meta); }
caption { padding-bottom: var(--squonk-roles-space-grouped); text-align: left; color: var(--squonk-roles-color-text-supporting); }
th, td {
  padding: var(--squonk-roles-space-grouped);
  text-align: left;
  vertical-align: top;
  border-bottom: var(--squonk-roles-border-width) solid var(--squonk-roles-color-divider);
}
tbody tr:last-child > * { border-bottom: 0; }
[dir="rtl"] th, [dir="rtl"] td, [dir="rtl"] caption { text-align: right; }
th { font-weight: var(--squonk-roles-type-strong); }

summary { cursor: pointer; font-weight: var(--squonk-roles-type-strong); }

/* Buttons. A link dressed as one takes the class. */

button, input[type="submit"], .squonk-button {
  display: inline-block;
  min-height: var(--squonk-presentation-control-height-default);
  margin: 0;
  padding: var(--squonk-roles-space-grouped) var(--squonk-components-button-padding-inline-default);
  font: inherit;
  font-size: var(--squonk-components-button-font-size-default);
  font-weight: var(--squonk-roles-type-strong);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
  color: var(--squonk-components-button-primary-text);
  background-color: var(--squonk-components-button-primary-background);
  background-image: var(--squonk-components-button-primary-image);
  border: var(--squonk-roles-border-width) solid transparent;
  border-radius: var(--squonk-roles-radius-control);
  cursor: pointer;
}
button:hover, input[type="submit"]:hover, .squonk-button:hover {
  color: var(--squonk-components-button-primary-hover-text);
  background-color: var(--squonk-components-button-primary-hover-background);
  background-image: var(--squonk-components-button-primary-hover-image);
}
button[data-variant="secondary"], .squonk-button[data-variant="secondary"] {
  color: var(--squonk-components-button-secondary-text);
  background-color: var(--squonk-components-button-secondary-background);
  background-image: none;
  border-color: var(--squonk-components-button-secondary-border);
}
button[data-variant="secondary"]:hover, .squonk-button[data-variant="secondary"]:hover {
  color: var(--squonk-components-button-secondary-hover-text);
  background-color: var(--squonk-components-button-secondary-hover-background);
  border-color: var(--squonk-components-button-secondary-hover-border);
}
button:disabled, input:disabled, select:disabled, textarea:disabled {
  opacity: var(--squonk-roles-state-disabled-opacity);
  cursor: not-allowed;
}

/* Forms */

label { font-size: var(--squonk-roles-type-label); font-weight: var(--squonk-roles-type-strong); color: var(--squonk-roles-color-label); }
fieldset { min-width: 0; padding: 0; border: 0; }
legend { padding: 0; margin-bottom: var(--squonk-roles-space-grouped); font-weight: var(--squonk-roles-type-strong); }

input, select, textarea { font: inherit; accent-color: var(--squonk-roles-color-accent); }
input[type="text"], input[type="email"], input[type="password"], input[type="search"],
input[type="tel"], input[type="url"], input[type="number"], input[type="date"], input[type="time"],
input:not([type]), select, textarea {
  display: block;
  width: 100%;
  min-height: var(--squonk-presentation-control-height-default);
  padding: var(--squonk-roles-space-grouped) var(--squonk-roles-control-padding-inline-default);
  /* Under 16px, an iPhone zooms the page when the field is pressed. */
  font-size: var(--squonk-roles-type-touch-field);
  color: var(--squonk-roles-color-field-text);
  background-color: var(--squonk-roles-color-field-background);
  border: var(--squonk-roles-border-width) solid var(--squonk-roles-color-field-border);
  border-radius: var(--squonk-roles-radius-control-square);
}
::placeholder { color: var(--squonk-roles-color-placeholder); opacity: 1; }

/* The ring, on everything that takes focus. */
:focus {
  outline: var(--squonk-roles-border-focus-width) solid var(--squonk-roles-color-focus-ring);
  outline-offset: var(--squonk-roles-border-focus-offset);
}
:focus:not(:focus-visible) { outline: none; }

::selection { color: var(--squonk-roles-color-on-text-selection); background-color: var(--squonk-roles-color-text-selection); }

/* A few pieces that have no element of their own. */

.squonk-page {
  max-width: 44rem;
  margin: 0 auto;
  padding: var(--squonk-components-prose-heading-gap) var(--squonk-roles-space-page-gutter);
}

.squonk-card {
  margin-bottom: var(--squonk-components-prose-gap);
  padding: var(--squonk-roles-space-distinct);
  color: var(--squonk-roles-color-on-surface);
  background-color: var(--squonk-roles-color-surface);
  border: var(--squonk-roles-border-width) solid var(--squonk-roles-color-outline);
  border-radius: var(--squonk-roles-radius-surface);
}

.squonk-notice {
  margin-bottom: var(--squonk-components-prose-gap);
  padding: var(--squonk-roles-space-grouped) var(--squonk-roles-space-separated);
  border: var(--squonk-roles-border-width) solid var(--squonk-roles-color-edge-strong);
  border-radius: var(--squonk-roles-radius-surface);
}

.squonk-supporting { color: var(--squonk-roles-color-text-supporting); }

.squonk-eyebrow {
  margin: 0 0 var(--squonk-roles-space-grouped);
  font-size: var(--squonk-roles-type-fine);
  font-weight: var(--squonk-roles-type-strong);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--squonk-roles-color-text-supporting);
}

.squonk-eyebrow + h1, .squonk-eyebrow + h2 { margin-top: 0; }

.squonk-field { margin-bottom: var(--squonk-components-prose-gap); }
.squonk-field > label { display: block; margin-bottom: var(--squonk-roles-space-field-gap); }

/* Margins rather than a gap, and pulled back so the ends still line up. */
.squonk-actions { margin: var(--squonk-roles-space-distinct) calc(-0.5 * var(--squonk-roles-space-action-gap)) calc(-1 * var(--squonk-roles-space-action-gap)); }
.squonk-actions > * { margin: 0 calc(0.5 * var(--squonk-roles-space-action-gap)) var(--squonk-roles-space-action-gap); }

@media (pointer: coarse) {
  button, input[type="submit"], .squonk-button, select,
  input[type="text"], input[type="email"], input[type="password"], input[type="search"],
  input[type="tel"], input[type="url"], input[type="number"], input[type="date"], input[type="time"],
  input:not([type]) { min-height: var(--squonk-roles-size-touch-target); }
  .squonk-button, button, input[type="submit"] { padding-top: 0.7em; padding-bottom: 0.7em; }
}

@media print {
  body, .squonk-card, pre, code { color: var(--squonk-roles-print-ink); background: none; }
}
`.trim();

const NAME = /--squonk-[a-z0-9-]+/g;

type Variables = Record<string, string>;

/** The roles a page's own styles build on, whether or not the rules here read them. */
const ROLES = /^--squonk-roles-(border|color|radius|space|type)-/;

/** The roles, and the variables `css` reads, with the ones those values read in turn. */
function used(css: string, all: Variables): string[] {
  const found = new Set<string>();
  const visit = (text: string) => {
    for (const name of text.match(NAME) ?? []) {
      if (found.has(name)) continue;
      if (!(name in all)) throw new Error(`The plain stylesheet reads ${name}, which the theme doesn't have.`);
      found.add(name);
      visit(all[name]);
    }
  };
  visit(css);
  for (const name of Object.keys(all)) if (ROLES.test(name)) visit(name);
  return Object.keys(all).filter((name) => found.has(name));
}

const block = (selector: string, scheme: string, names: string[], values: Variables, indent = "") =>
  [
    `${indent}${selector} {`,
    `${indent}  color-scheme: ${scheme};`,
    ...names.map((name) => `${indent}  ${name}: ${values[name]};`),
    `${indent}}`,
  ].join("\n");

/**
 * A stylesheet for a page with no React on it: a sign-in page a server
 * writes, a page on a wall display, an error page. It styles plain elements
 * with the same theme as the app, light and dark, and carries every value it
 * reads, so the page needs nothing else. The page's own styles can read the
 * theme's colours, spaces, corners, borders and type (`--squonk-roles-*`). Write the result to a file when the
 * app is built, or into a `<style>`.
 */
export function plainCss({
  primitives,
  colorBindings,
  addedColorPrimitives,
  roleBindings,
  mode = "auto",
  elements = true,
}: PlainCssOptions = {}): string {
  const values = (of: "light" | "dark"): Variables => {
    const all: Variables = { ...themeCssVariables(buildTheme(primitives, of, colorBindings, addedColorPrimitives, roleBindings)) };
    // A pill suits a one-line button. A box of several lines keeps a surface's corner instead.
    const control = all["--squonk-roles-radius-control"];
    all["--squonk-roles-radius-control-square"] = parseFloat(control) > 24 ? all["--squonk-roles-radius-surface"] : control;
    return all;
  };
  const first = values(mode === "dark" ? "dark" : "light");
  const names = used(RULES, first);
  const sheets = [block(":root", mode === "auto" ? "light" : mode, names, first)];

  if (mode === "auto") {
    const dark = values("dark");
    const changed = names.filter((name) => dark[name] !== first[name]);
    sheets.push(
      `@media (prefers-color-scheme: dark) {\n${block(':root:not([data-mode="light"])', "dark", changed, dark, "  ")}\n}`,
      block(':root[data-mode="dark"]', "dark", changed, dark)
    );
  }
  if (elements) sheets.push(RULES);
  return sheets.join("\n\n") + "\n";
}
