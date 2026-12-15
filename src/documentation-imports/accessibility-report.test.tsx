import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { AccessibilityReport, type AccessibilityReportData } from "./accessibility-report";

const component = (name: string, extra: Partial<AccessibilityReportData["components"][number]> = {}) => ({
  title: `Functional/${name}`,
  name,
  section: "Functional",
  firstStory: `functional-${name.toLowerCase()}--default`,
  stories: 4,
  audits: 8,
  checksPassed: 120,
  needsReview: [],
  accepted: [],
  open: [],
  ...extra,
});

const report: AccessibilityReportData = {
  generatedAt: "2026-12-15T00:00:00.000Z",
  engine: "axe-core 4.14.1",
  rules: ["wcag2a", "wcag22aa"],
  rulesOff: ["bypass"],
  modes: ["light", "dark"],
  totals: { components: 2, stories: 8, audits: 16, clean: 1, withExceptions: 1, withOpenFindings: 0 },
  exceptions: [],
  components: [
    component("Button"),
    component("Tag", {
      accepted: [
        {
          rule: "color-contrast",
          help: "Elements must meet contrast",
          helpUrl: "https://example.test/color-contrast",
          reason: "The label of a disabled tag.",
          stories: 1,
        },
      ],
    }),
  ],
};

test("Lists each component with its result, and exceptions come with their reason", async ({ mount }) => {
  const page = await mount(<AccessibilityReport report={report} />);
  await expect(page.getByText("WCAG 2.2 AA")).toBeVisible();
  const rows = page.getByRole("row");
  // Components with something to read sort first.
  await expect(rows.nth(1)).toContainText("Tag");
  await expect(rows.nth(1)).toContainText("1 accepted exception");
  await expect(rows.nth(1)).toContainText("The label of a disabled tag.");
  await expect(rows.nth(2)).toContainText("No findings");
  await expect(page.getByRole("link", { name: "Button" })).toHaveAttribute("href", "?path=/story/functional-button--default");
});

test("The filter narrows the table to matching components", async ({ mount }) => {
  const page = await mount(<AccessibilityReport report={report} />);
  await page.getByRole("searchbox", { name: "Filter components" }).fill("butt");
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Tag" })).toHaveCount(0);
});

test("Without a report it says how to produce one", async ({ mount, page }) => {
  await page.route("**/accessibility-report/report.json", (route) => route.fulfill({ status: 404, body: "" }));
  const view = await mount(<AccessibilityReport />);
  await expect(view.getByText("No audit in this build")).toBeVisible();
});
