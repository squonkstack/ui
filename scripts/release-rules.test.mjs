// Which commits make a release: Dependabot's never do, whatever their body says.
import assert from "node:assert/strict";
import test from "node:test";
import { analyzeCommits } from "@semantic-release/commit-analyzer";
import { generateNotes } from "@semantic-release/release-notes-generator";
import config from "../.releaserc.js";

const pluginConfig = (name) => config.plugins.find((p) => Array.isArray(p) && p[0] === name)[1];
const analyzerConfig = pluginConfig("@semantic-release/commit-analyzer");

const logger = { log() {}, error() {} };
const releaseFor = (...messages) =>
  analyzeCommits(analyzerConfig, { cwd: process.cwd(), logger, commits: messages.map((message, i) => ({ hash: String(i), message })) });

// The body of the Dependabot commit that made 2.0.0 (33425fd), cut down to the part that did it.
const DEPENDABOT_WITH_BREAKING_NOTE = `chore(deps-dev): bump the dev-minor-and-patch group across 1 directory with 17 updates

<li>feat(rules): add header-breaking-change to reject BREAKING CHANGE in
the header by <a href="https://github.com/chinmayajha">@chinmayajha</a></li>
<li><strong>rules:</strong> add header-breaking-change to reject
BREAKING CHANGE in the header (#5104)</li>`;

test("Dependabot commits make no release, even with BREAKING CHANGE in their body", async () => {
  assert.equal(await releaseFor(DEPENDABOT_WITH_BREAKING_NOTE), null);
  assert.equal(await releaseFor("chore(deps): bump react-aria-components\n\nBREAKING CHANGE: upstream"), null);
  assert.equal(await releaseFor("ci: bump the actions group with 7 updates\n\nBREAKING CHANGE: upstream"), null);
});

test("Other commits release as before", async () => {
  assert.equal(await releaseFor("feat(text-field): suggestions for free text"), "minor");
  assert.equal(await releaseFor("fix(select): keep the highlight"), "patch");
  assert.equal(await releaseFor("feat!: drop the old theme"), "major");
  assert.equal(await releaseFor("refactor(theme)!: remove `primitives` export"), "major");
  assert.equal(await releaseFor("refactor: tidy\n\nBREAKING CHANGE: the theme prop is gone"), "major");
  assert.equal(await releaseFor(DEPENDABOT_WITH_BREAKING_NOTE, "fix(select): keep the highlight"), "patch");
});

test("Release notes leave out Dependabot's quoted breaking changes, and keep real ones", async () => {
  const commits = [
    ["feat(text-field): suggestions for free text", "aaaaaaa"],
    ["refactor(theme)!: remove the primitives export", "bbbbbbb"],
    [DEPENDABOT_WITH_BREAKING_NOTE, "ccccccc"],
  ].map(([message, hash]) => ({ message, hash, committerDate: "2026-12-06T00:00:00Z" }));
  const notes = await generateNotes(pluginConfig("@semantic-release/release-notes-generator"), {
    cwd: process.cwd(),
    logger,
    commits,
    lastRelease: { gitTag: "v2.1.0", version: "2.1.0" },
    nextRelease: { gitTag: "v3.0.0", version: "3.0.0" },
    options: { repositoryUrl: "https://github.com/squonkstack/ui.git" },
  });
  assert.match(notes, /BREAKING CHANGES[\s\S]*remove the primitives export/);
  assert.match(notes, /suggestions for free text/);
  assert.doesNotMatch(notes, /deps-dev|header-breaking-change|in the header/);
});

const UPGRADE_NOTE_COMMIT = `feat(theme): tighten the default corner radii

UPGRADE NOTE: controls are 6px round instead of pills. Pass primitives={{ pillControls: true }} to keep pills.`;

test("An UPGRADE NOTE footer doesn't make a major release", async () => {
  assert.equal(await releaseFor(UPGRADE_NOTE_COMMIT), "minor");
  assert.equal(await releaseFor("fix(theme): darker focus ring\n\nUPGRADE NOTE: the focus ring is darker"), "patch");
});

test("Release notes put upgrade notes under their own heading, apart from breaking changes", async () => {
  const commits = [
    [UPGRADE_NOTE_COMMIT, "aaaaaaa"],
    ["refactor(theme)!: remove the primitives export", "bbbbbbb"],
  ].map(([message, hash]) => ({ message, hash, committerDate: "2026-12-06T00:00:00Z" }));
  const notes = await generateNotes(pluginConfig("@semantic-release/release-notes-generator"), {
    cwd: process.cwd(),
    logger,
    commits,
    lastRelease: { gitTag: "v2.1.0", version: "2.1.0" },
    nextRelease: { gitTag: "v3.0.0", version: "3.0.0" },
    options: { repositoryUrl: "https://github.com/squonkstack/ui.git" },
  });
  const upgrade = notes.split(/^### /m).find((section) => section.includes("Upgrade notes"));
  const breaking = notes.split(/^### /m).find((section) => section.includes("BREAKING CHANGES"));
  assert.match(upgrade, /controls are 6px round instead of pills/);
  assert.doesNotMatch(upgrade, /remove the primitives export/);
  assert.match(breaking, /remove the primitives export/);
  assert.doesNotMatch(breaking, /6px round/);
});
