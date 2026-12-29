import { describe, expect, it } from "vitest";
import { plainCss } from "./plain-css";

const variables = (css: string, selector: string) => {
  const from = css.indexOf(`${selector} {`);
  const body = css.slice(from, css.indexOf("}", from));
  return Object.fromEntries([...body.matchAll(/(--squonk-[a-z0-9-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
};

describe("plainCss", () => {
  const css = plainCss();

  it("carries every value it reads", () => {
    const set = variables(css, ":root");
    const read = new Set([...css.matchAll(/var\((--squonk-[a-z0-9-]+)\)/g)].map((m) => m[1]));
    expect(read.size).toBeGreaterThan(40);
    expect([...read].filter((name) => !(name in set))).toEqual([]);
    // Beyond those, only the roles: a server writes this into a page, so it stays small.
    expect(Object.keys(set).filter((name) => !read.has(name) && !name.startsWith("--squonk-roles-"))).toEqual([]);
    expect(set["--squonk-roles-color-page"]).toBeDefined();
    expect(css.length).toBeLessThan(32_000);
  });

  it("keeps to what a browser from 2018 understands", () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const later of ["@layer", "color-mix(", "clamp(", ":is(", ":where(", ":has(", "margin-block:", "margin-inline:", "padding-block:", "padding-inline:", "light-dark(", "oklch("]) {
      expect(rules, later).not.toContain(later);
    }
    expect(rules).not.toMatch(/(^|[\s;{])(gap|inset):/);
  });

  it("follows the device, and the page's own choice over it", () => {
    const light = variables(css, ":root");
    const chosen = variables(css, ':root[data-mode="dark"]');
    const device = variables(css, ':root:not([data-mode="light"])');
    expect(chosen["--squonk-components-page-background"]).not.toBe(light["--squonk-components-page-background"]);
    expect(device).toEqual(chosen);
  });

  it("writes one mode alone", () => {
    const dark = plainCss({ mode: "dark" });
    expect(dark).not.toContain("prefers-color-scheme");
    expect(dark).toContain("color-scheme: dark;");
    expect(variables(dark, ":root")["--squonk-components-page-background"]).toBe(
      variables(css, ':root[data-mode="dark"]')["--squonk-components-page-background"]
    );
  });

  it("takes the app's own theme", () => {
    const own = plainCss({ primitives: { fontFamily: "Lato, sans-serif", controlRadiusPx: 999, colors: { textPrimary: "#101214" } } });
    const set = variables(own, ":root");
    expect(set["--squonk-roles-type-font"]).toBe("Lato, sans-serif");
    expect(set["--squonk-components-page-text"]).toBe("#101214");
    // Pill buttons, but not a pill round a box of several lines.
    expect(set["--squonk-roles-radius-control"]).toBe("999px");
    expect(set["--squonk-roles-radius-control-square"]).toBe(set["--squonk-roles-radius-surface"]);
  });

  it("writes the variables alone for a page that lays itself out", () => {
    const only = plainCss({ elements: false });
    expect(only).not.toContain("h1");
    expect(css.startsWith(only.trimEnd())).toBe(true);
  });
});
