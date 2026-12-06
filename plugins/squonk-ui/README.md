# Squonk UI plugin

Gives a coding agent the instructions for building with [@squonkstack/ui](https://github.com/squonkstack/ui),
a React 19 component library built on React Aria. The `use-squonk-ui` skill tells the agent to look components
up in the catalog of the installed version instead of guessing props, to read the design guides before building
forms, overlays, tables and navigation, to theme an app by scope (brand colour, greys, switches, relief, light and
dark), and to run the library's ESLint rules.

## What it does and what it runs

- Adds one skill, `use-squonk-ui`. It contains instructions only: no hooks, no scripts, no bundled binaries.
- The skill may ask the agent to run, in your project, `npx @squonkstack/ui` (installs the library and registers the
  `squonk-ui` MCP server for your coding agent, and asks first), `node -p "require.resolve('@squonkstack/ui/skill')"`,
  and read-only `node -e` lookups into the installed package's `catalog.json` and `guides.json`.
- It sends nothing anywhere and stores no personal data. The only network use is npm installing the public
  `@squonkstack/ui` and `@squonkstack/ui-mcp` packages when you run the setup command.

## Install

- Claude Code: `/plugin marketplace add squonkstack/ui` then `/plugin install squonk-ui@squonk`
- Codex: `codex plugin marketplace add squonkstack/ui`
- VS Code / Copilot CLI: add `squonkstack/ui` to `chat.plugins.marketplaces`, or `/plugin marketplace add squonkstack/ui`
- Cursor: install `squonk-ui` from the Cursor marketplace
- Any agent skills host: `npx skills add squonkstack/ui --skill use-squonk-ui`

MIT licensed. Source and issues: https://github.com/squonkstack/ui
