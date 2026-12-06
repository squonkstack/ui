<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/squonk-ui-components-dark.svg">
    <img src="public/squonk-ui-components.svg" alt="SquonkUI" width="320">
  </picture>
</p>

<p align="center">
  Accessible React 19 components, a theme and patterns, in light and dark,<br>
  built on React Aria and ready for coding agents.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@squonkstack/ui"><img src="https://img.shields.io/npm/v/@squonkstack/ui?label=%40squonkstack%2Fui" alt="npm version"></a>
  <a href="https://github.com/squonkstack/ui/actions/workflows/ci.yml"><img src="https://github.com/squonkstack/ui/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/@squonkstack/ui" alt="MIT licence"></a>
  <a href="https://ui.squonkstack.io/"><img src="https://img.shields.io/badge/docs-ui.squonkstack.io-0b5fff" alt="Documentation"></a>
</p>

# @squonkstack/ui

**Documentation, live examples and design guides: [ui.squonkstack.io](https://ui.squonkstack.io/)**

<p align="center">
  <img src="media/readme/component-gallery.jpg" alt="The Squonk UI documentation site, open on the component overview: live Button, IconButton, Link, TextField, Select, Checkbox and Radio examples in the light theme." width="920">
</p>

<p align="center">
  <img src="media/readme/member-dashboard-light.jpg" alt="Member dashboard example on ui.squonkstack.io in the light theme: dues alert, stat cards and a membership table." width="920">
</p>

<p align="center">
  <img src="media/readme/member-dashboard-dark.jpg" alt="The same member dashboard on ui.squonkstack.io in the dark theme." width="920">
</p>

The pictures are the published docs site, [ui.squonkstack.io](https://ui.squonkstack.io/): the [component overview](https://ui.squonkstack.io/?path=/docs/components-overview--docs) and the [member dashboard](https://ui.squonkstack.io/?path=/story/examples-member-dashboard--overview) in light and dark.

## Why Squonk UI

- **Agent-ready.** The package ships a skill (`@squonkstack/ui/skill`) and a machine-readable catalog (`@squonkstack/ui/catalog.json`). [`@squonkstack/ui-mcp`](./packages/ui-mcp/README.md) connects Claude Code, Codex, VS Code and Cursor to that catalog and shows the library's stories with live controls, rendered with the components your app has installed.
- **Accessible by default.** Interactive components are built on [React Aria](https://react-spectrum.adobe.com/react-aria/), so keyboard, focus and screen-reader behaviour come from a well-tested base.
- **No styling runtime.** Styles are CSS Modules, published as one static stylesheet. There is no CSS-in-JS and no style registry, so server rendering and the Next.js App Router need no extra setup. `"use client"` boundaries are preserved in the build, so a page or layout can stay a Server Component.
- **Import only what you use.** Every component is its own entry point (`@squonkstack/ui/button`), fully typed, with JSDoc on every public prop.
- **Forms and tables included.** Form fields on TanStack Form, validated with a [Zod](https://zod.dev/) schema your app installs, and data tables on TanStack Table, styled to match.
- **Themes.** Light and dark are both built in, and any subtree can switch. Components bind to purpose tokens (`--squonk-roles-*`, `--squonk-components-*`) exposed as `--squonk-*` CSS variables.

## How it compares

A map of what each project documents, not a ranking. Checked December 2026.

| | Squonk UI | shadcn/ui | Mantine | React Spectrum |
| --- | --- | --- | --- | --- |
| What you add | An npm package. Import `@squonkstack/ui/button`. | The CLI copies each component's source into the app. You own that code. | npm packages such as `@mantine/core`. | npm packages. React Spectrum is the styled set; React Aria Components are the unstyled behaviour this library builds on. |
| Accessible behaviour | [React Aria Components](https://react-spectrum.adobe.com/react-aria/). | [Base UI](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default) by default for new projects. Radix remains supported. | Mantine's own components, [documented as following WAI-ARIA](https://help.mantine.dev/q/are-mantine-components-accessible). | [React Aria](https://react-aria.adobe.com/). |
| Styles | CSS Modules, one static stylesheet, no CSS-in-JS runtime. | [Tailwind CSS](https://ui.shadcn.com/docs/installation/manual) in the copied source. | [CSS Modules shipped as CSS](https://mantine.dev/styles/css-modules/), no runtime style engine. | [Spectrum's theme](https://react-spectrum.adobe.com/v3/theming.html). React Aria Components ship no styles. |
| App Router | Static CSS, so no style registry. Entry points keep `"use client"`. A Server Component can render a component that does not need your own callbacks. | [`rsc: true`](https://ui.shadcn.com/docs/components-json) makes the CLI add `"use client"` to client components. | [Package entries include `"use client"`](https://help.mantine.dev/q/server-components). They are client components, not Server Components. | [Client-only](https://github.com/adobe/react-spectrum/pull/5826). Import them from a client component. |
| Light and dark | Both modes, and any subtree can switch. | [CSS variables, with dark mode via a `.dark` class](https://ui.shadcn.com/docs/theming). | [Colour scheme](https://mantine.dev/llms/guides-next.md) via `MantineProvider`. | [Light and dark colour schemes](https://react-spectrum.adobe.com/v3/theming.html). |
| Coding agents | A skill and `catalog.json` in the package, and an MCP server that renders the library's stories with live controls. | A CLI, plus agent skills in the [shadcn/ui repository](https://github.com/shadcn-ui/ui/tree/main/skills). | Docs, including [Markdown for agents](https://mantine.dev/llms/guides-next.md). | Docs, plus a Spectrum 2 skill in the [react-spectrum repository](https://github.com/adobe/react-spectrum/tree/main/packages/dev/s2-docs/skills). |

## Quick start

In an existing React 19 app:

```sh
npm install @squonkstack/ui
```

Import the styles once at the app root, wrap the tree, and render a component:

```tsx
import { Button } from "@squonkstack/ui/button";
import "@squonkstack/ui/fonts.css";
import "@squonkstack/ui/styles.css";
import { SquonkThemeProvider } from "@squonkstack/ui/theme-provider";

export function App() {
  return (
    <SquonkThemeProvider mode="light" withGlobalStyles>
      <Button>Continue</Button>
    </SquonkThemeProvider>
  );
}
```

React and React DOM 19.2 or later, within 19.x. There is nothing to sign in to.

To try it without a local app, open the starter in this repository. It installs the published package:

- [StackBlitz](https://stackblitz.com/github/squonkstack/ui/tree/main/examples/starter?file=src/App.tsx)
- [CodeSandbox](https://codesandbox.io/p/github/squonkstack/ui/tree/main/examples/starter?file=src/App.tsx)

The links use `main`. From a checkout: `cd examples/starter && npm install && npm run dev`.

To also connect coding agents, in the app's folder:

```sh
npx @squonkstack/ui --yes
```

It installs `@squonkstack/ui` (and, unless you pass `--no-mcp`, [`@squonkstack/ui-mcp`](./packages/ui-mcp/README.md)), connects the `squonk-ui` MCP server to Claude Code, Codex, VS Code or Cursor, and adds a short `@squonkstack/ui` section to `AGENTS.md` that points agents at the skill shipped in the package. It only changes files in the app's folder. Claude Desktop's settings are user-wide, so it sets that up only when you tick it in the list or pass `--agents claude-desktop`, never under `--yes`. Pass `--help` for the other options.

## Node.js

Three different floors, because three different things run on Node:

| | Node |
| --- | --- |
| Importing components in an app | No Node floor. They run in the browser and in your framework's server render. Use whatever Node version that framework requires. |
| `npx @squonkstack/ui` and `@squonkstack/ui-mcp` | **20.12 or later.** `@clack/prompts` declares `>=20.12.0`, and the MCP SDK declares `>=20`. `@squonkstack/ui-mcp` publishes that floor in `engines`. |
| Working in this repository, and publishing | The version in [`.nvmrc`](.nvmrc). semantic-release, a devDependency, requires `^22.14.0 \|\| >=24.10.0`. That range is not copied onto the library package. |

`@squonkstack/ui` does not set `engines`. The old `^22.14.0 \|\| >=24.10.0` range was the release tool's requirement, and it made npm warn on install for apps that never run that tool.

## Installing by hand

```sh
npm install @squonkstack/ui
```

**Styles.** Import the component stylesheet once at your app root. It declares
every `--squonk-*` theme variable; without it, components render unstyled.

```ts
import "@squonkstack/ui/styles.css";
```

**Fonts.** The theme uses Inter for text and Space Grotesk for display
headings, shipped as self-hosted variable fonts (SIL Open Font License 1.1),
so there is no font CDN. Without `fonts.css`, text falls back to Helvetica
Neue or Arial.

```ts
import "@squonkstack/ui/fonts.css";
```

**Theme provider.** Mount `SquonkThemeProvider` above library components.
`withGlobalStyles` is opt-in: it sets the body margin, background, text colour
and font family. It is not a CSS reset; omit it when your app owns those styles.

**Per-component imports** keep dependencies explicit. The root export
(`@squonkstack/ui`) is also supported.

```tsx
import { Button } from "@squonkstack/ui/button";
import { Card } from "@squonkstack/ui/card";
```

**Forms** are built on TanStack Form and validate with a
[Zod](https://zod.dev/) schema, which your app installs:

```sh
npm install zod
```

**Server rendering.** Import `styles.css` like any stylesheet; there is no
style collection step. Entry points keep their `"use client"` directive, so
pages and layouts can stay Server Components and render library components
directly. Two things need a `"use client"` file of your own, because they pass
functions or use hooks: forms (`useAppForm`), and table columns with a
`render` function.

**Size.** `styles.css` is one stylesheet for every component, about 230 kB
(29 kB gzipped). JavaScript is tree-shaken: an app pays for the components it
imports and their dependencies: the charts bring in Recharts, and the network
graph d3-force.

**Lint rules.** `@squonkstack/ui/eslint` warns when code rebuilds a control
the library already has, imports from internals or hard-codes a colour. It
needs ESLint 9 or later with a flat config (`eslint.config.js`); some app
templates now ship a different linter, so install ESLint first if yours has
none. Then add `...squonkUi.configs.recommended` to `eslint.config.js`.

## For coding agents

The package ships a skill for agents that build apps with it: setup, finding
components, composition rules, theme scoping, accessibility and what the
library doesn't provide. It lives in the installed package, so an agent always
reads the guidance for the version your project has, next to a catalog of
every component:

```sh
node -p "require.resolve('@squonkstack/ui/skill')"         # skills/use-squonk-ui/SKILL.md
node -p "require.resolve('@squonkstack/ui/catalog.json')"  # component catalog for this version
```

`npx @squonkstack/ui` sets this up for you. It runs
`npx @squonkstack/ui-mcp init` at the same version, which registers the
`squonk-ui` MCP server and adds the `AGENTS.md` section (imported into
`CLAUDE.md`). The MCP server looks components up in the catalog and shows the
library's **stories with live controls**, rendered with your app's installed
components: inside the chat in hosts that support MCP Apps, and at a local URL
elsewhere. See [Working with your agent](https://ui.squonkstack.io/?path=/docs/get-started-working-with-your-agent--docs).

The docs site also publishes [llms.txt](https://ui.squonkstack.io/llms.txt) and
[llms-full.txt](https://ui.squonkstack.io/llms-full.txt): the same install notes,
component list and design guides, for an agent that fetches the site. They are
generated from the catalog when the site is built. The installed package is
still the copy that matches your version.

To wire it up by hand, point your agent at the installed skill rather than
copying it, for example: "When the project depends on `@squonkstack/ui`, read
the skill at `require.resolve('@squonkstack/ui/skill')` and follow it."

## Versioning

`@squonkstack/ui` follows [semantic versioning](https://semver.org/).
`@squonkstack/ui` and `@squonkstack/ui-mcp` are released together at the same
version.

- Additive exports, optional props and new tokens are minor releases.
- Removing or renaming exports, props or tokens, narrowing accepted types,
  changing established default behaviour or raising a supported React or Node
  floor is a major release, with migration notes.

Release notes for every version are on
[GitHub Releases](https://github.com/squonkstack/ui/releases). Every version is
published from CI with
[npm provenance](https://docs.npmjs.com/generating-provenance-statements);
`npm audit signatures` verifies it.

## Contributing

Bug reports, accessibility reports, ideas and pull requests are welcome. Read
[CONTRIBUTING.md](CONTRIBUTING.md) to set up the repository and for how changes
are reviewed and released. This project follows a
[Code of Conduct](CODE_OF_CONDUCT.md).

- Questions: [GitHub Discussions](https://github.com/squonkstack/ui/discussions)
- Bugs and feature requests: [Issues](https://github.com/squonkstack/ui/issues/new/choose)
- Security: report privately, see [SECURITY.md](SECURITY.md)

## Licence

[MIT](./LICENSE). Bundled fonts and other third-party material are listed in
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
