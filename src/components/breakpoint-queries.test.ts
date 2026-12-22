import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildTheme } from "../theme/theme";

// CSS Modules can't read the theme's breakpoints in a media query, so the
// values are written out. This keeps them the same.
describe("breakpoints written in component styles", () => {
  const { breakpoints } = buildTheme();
  const styles = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

  it("a full-screen Modal floats from the tablet breakpoint", () => {
    expect(styles("./functional/modal/modal.module.css")).toContain(`(min-width: ${breakpoints.tablet})`);
  });

  it("a stacked Table spreads out from the mobile breakpoint", () => {
    expect(styles("./functional/table/table.module.css")).toContain(`(min-width: ${breakpoints.mobile})`);
  });
});
