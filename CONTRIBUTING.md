# Contributing to `@squonkstack/ui`

## How to contribute

- **Have working code?** Open a **pull request** against `main`. Describe the
  problem, the change, and how you verified it.
- **Have an idea or found a bug?** Open an **issue**. Say what you were trying to
  achieve, what happened, and which component or page is involved.

Read [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) before adding or changing a component.
Reviewers check changes against [`REVIEW_GUIDE.md`](REVIEW_GUIDE.md). A
maintainer approves every merge.

If you use a coding assistant, point it at the repository skills in
[`.claude/skills/`](.claude/skills/README.md).

Everyone taking part is expected to follow the
[Code of Conduct](CODE_OF_CONDUCT.md). Questions go to
[Discussions](https://github.com/squonkstack/ui/discussions); security problems
are reported privately (see [SECURITY.md](SECURITY.md)).

## Setting up

You need Node at the version in [`.nvmrc`](.nvmrc) and, for the component
tests, Docker Desktop: snapshots are taken in a Playwright container so font
rendering matches CI. That Node version is for working in this repository.
Apps that only install the components are not held to it, and the setup
command and MCP server need Node 20.12 or later. See the README.

```bash
git clone https://github.com/squonkstack/ui.git
cd ui
nvm use
npm ci
npm run dev      # Storybook on http://localhost:6006
```

| Script                                                | What it does                                                         |
| ----------------------------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                                         | Storybook development server                                         |
| `npm run build`                                       | Builds the library into `dist/`                                      |
| `npm run build-storybook`                             | Builds the documentation site                                        |
| `npm run lint`, `npm run typecheck`                   | ESLint and TypeScript                                                |
| `npm run test:unit`                                   | Vitest unit tests for the theme and utilities                        |
| `npm test`                                            | Playwright component, accessibility and visual tests, in Docker      |
| `npm run test:package`                                | Packs the library and checks it in consumer fixtures (after a build) |
| `npm run catalog:generate`, `npm run tokens:generate` | Regenerate the component catalog and `tokens.css`                    |

Components live in `src/components/`, the theme in `src/theme/`, the MCP server
and setup command in `packages/ui-mcp/`, and the theme devtools extension in
`packages/ui-devtools/`. `public/brand/` holds the Squonk logos;
`public/squonk-ui*.svg` are the SquonkUI lockups in the Storybook sidebar, and
`public/og.png` is the link preview card (`node scripts/generate-og-image.mjs`
renders it again). `npm run build-storybook` also writes `llms.txt` and
`llms-full.txt` into the built site.

## Before you open a pull request

Run the same checks CI runs:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:scripts
npm run catalog:check
npm run tokens:check
node scripts/sync-agent-plugin.mjs --check
```

Run `npm run test` for the Playwright component tests when you change a
component's rendering. It needs Docker so the snapshots match CI.

When you change the theme, run `npm run tokens:generate` and commit the updated
`src/theme/tokens.css`.

When you add, rename or remove a component or story, run `npm run catalog:generate`
and commit the updated `COMPONENT_LIST.md` and `public/design-catalog.json`.

## Commits

All commits are **Conventional Commits**, enforced by commitlint (the husky
`commit-msg` hook will reject a malformed header). `fix:`/`perf:` → patch, `feat:` →
minor, `!` or a `BREAKING CHANGE:` footer → major. Header ≤72 chars, lowercase
subject, scope from the allowlist. Dependabot's commits (`chore(deps):`,
`chore(deps-dev):`, `ci:`) never release, even when the upstream changelog in
their body says `BREAKING CHANGE`; `.releaserc.js` sets this. A visible change that
isn't breaking (a new default look, say) gets an `UPGRADE NOTE:` footer saying what
apps will notice and how to keep the old behaviour: it goes under "Upgrade notes" in
the release notes, which `@squonkstack/ui-mcp`'s `upgrade_library` tool shows agents,
and doesn't change the version bump.

Choose the type by its effect on the published package. Changes that touch only the
documentation site, Storybook, stories, MDX, tests, scripts or CI use `docs:`,
`test:`, `ci:` or `chore:`, even when they fix a bug there, because `fix:` and `feat:`
publish a new version. Pull requests land as merge commits, so every commit on the
branch counts toward the release, not just the pull request title; give each one the
right type, and give the pull request a Conventional Commits title too.

`skills/use-squonk-ui/SKILL.md` ships in the package, so a change to it reaches
consumers only through a release. Use `fix(skill):` for corrections and
`feat(skill):` for new guidance. When you add, rename or remove a public component,
prop or pattern, update the skill in the same pull request; the packed-package
check fails if the skill imports something the package does not export.

Removing or renaming a public export, prop or token is a breaking change. Mark it
with `!` and describe the migration in the commit body.

## Merging

Open a pull request against `main`; a ruleset blocks direct pushes. A pull
request merges when its required checks pass and a maintainer has approved it. CI runs lint, typecheck,
commitlint, the exports, catalog, token and agent-plugin sync checks, the unit, script, ui-mcp and
devtools tests, the build and packed-package check, the Playwright component
tests and the Storybook build. Merges are merge commits, so every commit on the
branch keeps its type and counts toward the release.

## Releases

Every merge to `main` runs semantic-release in the CI workflow's `release` job.
When the commits call for it, it publishes `@squonkstack/ui` and `@squonkstack/ui-mcp`
together at one version to the public npm registry with provenance, tags it
(`vX.Y.Z`) and creates a GitHub Release with the notes. It commits nothing back
to `main`. When this run created that tag, the same job then publishes
`@squonkstack/ui-mcp` to the [MCP Registry](https://registry.modelcontextprotocol.io)
as `io.github.squonkstack/ui-mcp`. `packages/ui-mcp/server.json` keeps
`0.0.0-development` in git; the job stamps both version fields from the new tag
after semantic-release, then authenticates with GitHub OIDC
(`mcp-publisher login github-oidc`). The registry step uses `continue-on-error`
so a preview-registry failure cannot fail an npm release that already
published. It retries when npm has not listed the new version yet. A release
that missed the registry for that reason is not retried by re-running the
release job, because the tag is already on the commit. Run the CI workflow
manually with the input `mcp_registry_version` set to that version (for
example `2.1.1`). Pushing a change to
`.github/workflows/publish-mcp-registry.yml` on `main` does the same for
`2.1.1` when the registry does not already have that version. `mcpName` in `packages/ui-mcp/package.json` is what the registry
reads from the published tarball, so the commit that adds or changes it has to
be a `fix` or `feat` (a `ci` or `chore` commit does not publish a version). So:

- Leave `0.0.0-development` as the `version` in both `package.json` files.
- Don't add to `CHANGELOG.md`; release notes live on GitHub Releases.

Maintainers can preview the next version with `npx semantic-release --dry-run`.
It skips publishing but contacts the remotes, so run it only with release
credentials.
