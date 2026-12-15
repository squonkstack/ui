import assert from "node:assert/strict";
import test from "node:test";
import { buildAccessibilityReport } from "./accessibility-report.mjs";
import { exceptionCovers } from "./test-stories-accessibility.mjs";

const violation = (rule) => ({
  rule,
  impact: "serious",
  help: `About ${rule}`,
  helpUrl: `https://example.test/${rule}`,
  nodes: [],
  nodeCount: 1,
});

const run = {
  summary: { axeTags: ["wcag2a"], rulesOff: ["bypass"], stories: 3, audits: 6 },
  exceptions: [
    { rule: "color-contrast", story: "functional-tag--*", reason: "Disabled." },
  ],
  results: [
    ...["light", "dark"].map((mode) => ({
      story: "functional-tag--disabled",
      title: "Functional/Tag",
      name: "Disabled",
      mode,
      passes: 10,
      incomplete: ["color-contrast"],
      violations: [violation("color-contrast")],
    })),
    ...["light", "dark"].map((mode) => ({
      story: "functional-tag--default",
      title: "Functional/Tag",
      name: "Default",
      mode,
      passes: 12,
      incomplete: [],
      violations: [],
    })),
    ...["light", "dark"].map((mode) => ({
      story: "components-inputs-slider--default",
      title: "Components/Inputs/Slider",
      name: "Default",
      mode,
      passes: 8,
      incomplete: [],
      violations: mode === "dark" ? [violation("target-size")] : [],
    })),
  ],
};

test("groups audits by component and separates accepted from open findings", () => {
  const report = buildAccessibilityReport(run, {
    axeVersion: "4.14.1",
    generatedAt: "2026-12-15T00:00:00.000Z",
    exceptionCovers,
  });
  assert.equal(report.engine, "axe-core 4.14.1");
  assert.deepEqual(report.totals, {
    components: 2,
    stories: 3,
    audits: 6,
    clean: 0,
    withExceptions: 1,
    withOpenFindings: 1,
  });
  const [slider, tag] = report.components;
  assert.equal(slider.name, "Slider");
  assert.equal(slider.open[0].rule, "target-size");
  assert.equal(slider.accepted.length, 0);
  assert.equal(tag.stories, 2);
  assert.equal(tag.audits, 4);
  assert.equal(tag.checksPassed, 44);
  assert.deepEqual(tag.needsReview, ["color-contrast"]);
  assert.deepEqual(tag.accepted, [
    {
      rule: "color-contrast",
      help: "About color-contrast",
      helpUrl: "https://example.test/color-contrast",
      reason: "Disabled.",
      stories: 1,
    },
  ]);
  assert.equal(tag.firstStory, "functional-tag--disabled");
});

test("lists every exception with its reason", () => {
  const report = buildAccessibilityReport(run, {
    axeVersion: "4.14.1",
    generatedAt: "2026-12-15T00:00:00.000Z",
    exceptionCovers,
  });
  assert.deepEqual(report.exceptions, [
    { rule: "color-contrast", story: "functional-tag--*", reason: "Disabled." },
  ]);
});
