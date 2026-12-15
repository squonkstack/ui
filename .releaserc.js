// semantic-release runs in the release job of .github/workflows/ci.yml on every push to main.
// It reads the version from git tags, publishes @squonkstack/ui and @squonkstack/ui-mcp
// to npmjs.com at the same version (trusted publishing over OIDC, with provenance), tags it and creates a
// GitHub Release with the notes. It commits nothing back to main, so
// package.json keeps the 0.0.0-development placeholder.
import createPreset from "conventional-changelog-conventionalcommits";

// The Conventional Commits preset, which commitlint already enforces: unlike the
// default (Angular) preset it reads "!" after the type as a breaking change, as
// the commit-and-release skill tells contributors to mark one.
const preset = "conventionalcommits";

// Dependabot's commits carry the upstream changelogs in their body, and those can
// hold the words "BREAKING CHANGE" (a commitlint release once did, and made 2.0.0
// a major release that changed nothing here). Its commits are chore(deps),
// chore(deps-dev) and ci, as .github/dependabot.yml sets them. They never release
// by themselves: a release rule that matches decides, so the default
// breaking-change rule is not consulted. Their notes are left out of the release
// notes too. Upgrading a dependency in a way that changes this library's API
// takes a commit of its own (feat!:, or a BREAKING CHANGE footer).
const DEPENDENCY_COMMITS = [
  { type: "chore", scope: "deps" },
  { type: "chore", scope: "deps-dev" },
  { type: "ci" },
];
export const releaseRules = DEPENDENCY_COMMITS.map((rule) => ({ ...rule, release: false }));
const isDependencyCommit = (commit) =>
  DEPENDENCY_COMMITS.some((rule) => rule.type === commit.type && (!rule.scope || rule.scope === commit.scope));
const presetWriter = createPreset().writer;

// An "UPGRADE NOTE:" footer describes a visible change that isn't breaking (a
// new default look, say) and how to keep the old behaviour. It goes under its
// own "Upgrade notes" heading in the release notes, which the MCP server's
// upgrade_library tool reads back for apps that upgrade. Only the notes
// generator knows the keyword: to the commit analyzer it stays footer text,
// so it never makes a major release the way a BREAKING CHANGE note does.
export const UPGRADE_NOTE = "UPGRADE NOTE";
export const parserOpts = { noteKeywords: ["BREAKING CHANGE", "BREAKING-CHANGE", UPGRADE_NOTE] };
const isUpgradeNote = (note) => note.title.toUpperCase().replace("-", " ").startsWith(UPGRADE_NOTE);

export const writerOpts = {
  transform: (commit, context) => {
    const input = isDependencyCommit(commit) ? { ...commit, notes: [] } : commit;
    const output = presetWriter.transform(input, context);
    // The preset titles every note "BREAKING CHANGES"; give upgrade notes their own.
    if (output?.notes) {
      output.notes = output.notes.map((note, i) => (input.notes[i] && isUpgradeNote(input.notes[i]) ? { ...note, title: "Upgrade notes" } : note));
    }
    return output;
  },
};

export default {
  branches: ["main"],
  repositoryUrl: "https://github.com/squonkstack/ui.git",
  plugins: [
    ["@semantic-release/commit-analyzer", { preset, releaseRules }],
    ["@semantic-release/release-notes-generator", { preset, parserOpts, writerOpts }],
    "@semantic-release/npm",
    // @squonkstack/ui-mcp ships with the library at the same version.
    ["@semantic-release/npm", { pkgRoot: "packages/ui-mcp" }],
    // Build after the npm plugins have written the release version into both
    // package.json files: semantic-release runs every plugin's prepare step
    // before any publish step, so the built files (such as
    // dist/stories/manifest.json) carry the real version, not the placeholder.
    [
      "@semantic-release/exec",
      { prepareCmd: "npm run build && npm run build -w @squonkstack/ui-mcp" },
    ],
    "@semantic-release/github",
  ],
};
