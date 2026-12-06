import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import {
  SITE,
  docsUrl,
  firstSentence,
  llmsFull,
  llmsIndex,
  publicLinks,
} from "./generate-llms.mjs";

const root = resolve(import.meta.dirname, "..");

test("docs addresses are absolute and a sentence is one sentence", () => {
  assert.equal(
    docsUrl("?path=/docs/functional-button--docs"),
    `${SITE}?path=/docs/functional-button--docs`
  );
  assert.equal(
    firstSentence("`Button` runs an action. It does not navigate."),
    "Button runs an action."
  );
});

test("MCP resource links become docs URLs", () => {
  const links = {
    guides: new Map([
      ["foundations-theme", `${SITE}?path=/docs/foundations-theme--docs`],
    ]),
    components: new Map([
      ["button", `${SITE}?path=/docs/functional-button--docs`],
    ]),
  };
  const text = publicLinks(
    "See [Theme](squonk-ui://guides/foundations-theme) and [Button](squonk-ui://components/button). The catalog resource stays squonk-ui://catalog.",
    links
  );
  assert.match(text, new RegExp(`${SITE}\\?path=/docs/foundations-theme--docs`));
  assert.match(text, new RegExp(`${SITE}\\?path=/docs/functional-button--docs`));
  assert.match(text, /squonk-ui:\/\/catalog/);
  assert.doesNotMatch(text, /squonk-ui:\/\/guides\//);
  assert.doesNotMatch(text, /squonk-ui:\/\/components\//);
});

test("the index and the full file describe install, Node and the real catalog", () => {
  const catalog = JSON.parse(
    readFileSync(resolve(root, "public/design-catalog.json"), "utf8")
  );
  const guides = JSON.parse(
    readFileSync(resolve(root, "public/design-guides.json"), "utf8")
  );
  const index = llmsIndex(catalog, guides);
  assert.match(index, /^# Squonk UI/);
  assert.match(index, /npm install @squonkstack\/ui/);
  assert.match(index, /Node 20\.12 or later/);
  assert.match(index, /@squonkstack\/ui\/button/);
  assert.match(index, /preview_story/);
  assert.match(
    index,
    new RegExp(`${SITE}\\?path=/docs/functional-button--docs`)
  );
  assert.match(index, new RegExp(`${SITE}llms-full\\.txt`));
  assert.equal(index.split("\n").filter((line) => line.startsWith("- [")).length, catalog.components.length + guides.guides.length);

  const full = llmsFull(catalog, guides);
  assert.match(full, /# Getting started/);
  assert.match(full, /# Button/);
  assert.match(full, /Entry: `@squonkstack\/ui\/button`/);
  assert.doesNotMatch(full, /squonk-ui:\/\/guides\/[a-z0-9-]+/);
  assert.doesNotMatch(full, /squonk-ui:\/\/components\/[a-z0-9-]+/);
  assert.match(full, /squonk-ui:\/\/guides\/\{id\}/);
});
