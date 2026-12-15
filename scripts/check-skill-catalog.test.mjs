import assert from "node:assert/strict";
import test from "node:test";
import { findSkillProblems } from "./check-skill-catalog.mjs";

const catalog = {
  components: [
    { exports: ["DatePicker", "Calendar"] },
    { exports: ["Button"] },
  ],
};
const packageJson = {
  exports: { ".": {}, "./button": {}, "./date-picker": {}, "./styles.css": "" },
};

test("passes when the skill agrees with the catalog and the exports", () => {
  const skill = [
    "Import `Button` from `@squonkstack/ui/button` and load `@squonkstack/ui/styles.css`.",
    "- Not provided: tree views and a TimeField.",
    "| Kind | Examples | Takes |",
    "| --- | --- | --- |",
    "| Functional | `Button`, `DatePicker` | Variants |",
  ].join("\n");
  assert.deepEqual(findSkillProblems(skill, catalog, packageJson), []);
});

test("flags a component listed as not provided that the catalog exports", () => {
  const problems = findSkillProblems(
    "- Not provided: DatePicker, Slider and\n  tree views.",
    catalog,
    packageJson
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0], /DatePicker/);
});

test("flags an import path the package does not export", () => {
  const problems = findSkillProblems(
    "Use `@squonkstack/ui/date-field`.",
    catalog,
    packageJson
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0], /date-field/);
});

test("flags a component in the kinds table that the catalog does not export", () => {
  const skill =
    "| Kind | Examples | Takes |\n| --- | --- | --- |\n| Functional | `Button`, `Carousel` | Variants |\n\nAfter the table `Whatever` is prose.";
  const problems = findSkillProblems(skill, catalog, packageJson);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Carousel/);
});
