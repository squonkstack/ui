// Writes llms.txt and llms-full.txt into the built documentation site so an
// agent that fetches https://ui.squonkstack.io/llms.txt gets the library,
// install, components and MCP usage without crawling Storybook. The short
// file is an index; the full file inlines the design guides and each
// component's documented guidance. Both are generated from the catalog, so
// they stay in step with the package. Storybook copies public/ at build
// time and does not know about these files; this runs after `storybook build`,
// like scripts/generate-sitemap.mjs.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = "https://ui.squonkstack.io/";

/** Absolute docs URL for a catalog or guide `?path=` address. */
export function docsUrl(path, site = SITE) {
  if (!path) return site;
  return path.startsWith("http") ? path : `${site}${path.replace(/^\//, "")}`;
}

/** First sentence, with markdown backticks removed, for the short index. */
export function firstSentence(text) {
  const plain = String(text ?? "")
    .replace(/`/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentence = plain.match(/^.*?[.!?](?:\s|$)/);
  return (sentence ? sentence[0] : plain).trim();
}

/**
 * Turns MCP resource links into docs-site URLs. The public file is read
 * without the MCP server, so `squonk-ui://` would not resolve.
 * @param {string} text
 * @param {{ guides: Map<string, string>, components: Map<string, string> }} links
 */
export function publicLinks(text, links, site = SITE) {
  return String(text)
    .replace(/squonk-ui:\/\/guides\/([a-z0-9-]+)/g, (match, id) => {
      return links.guides.get(id) ?? `${site}?path=/docs/${id}--docs`;
    })
    .replace(/squonk-ui:\/\/components\/([a-z0-9-]+)/g, (match, id) => {
      return links.components.get(id) ?? match;
    });
}

function linkMaps(catalog, guides, site) {
  return {
    guides: new Map(
      (guides.guides ?? []).map((guide) => [guide.id, docsUrl(guide.docsUrl, site)])
    ),
    components: new Map(
      (catalog.components ?? []).map((component) => [
        component.id,
        docsUrl(component.docsUrl, site),
      ])
    ),
  };
}

function overview(site) {
  return [
    "# Squonk UI",
    "",
    "> Accessible React 19 components, a theme and patterns, in light and dark, built on React Aria and ready for coding agents.",
    "",
    `Documentation, live examples and design guides: ${site}`,
    "Source: https://github.com/squonkstack/ui",
    "npm: `@squonkstack/ui` and `@squonkstack/ui-mcp`, released together under the MIT licence.",
    "",
    "Interactive components are built on React Aria Components. Styles are CSS Modules compiled into one static stylesheet (`@squonkstack/ui/styles.css`), with no CSS-in-JS runtime, so server rendering and the Next.js App Router need no style registry. Entry points keep their `\"use client\"` directive. Import each component from its own entry (`@squonkstack/ui/button`). Forms use TanStack Form and validate with Zod, which the app installs. Tables use TanStack Table. Light and dark are both built in, and any subtree can switch.",
    "",
    "## Install",
    "",
    "React and React DOM 19.2 or later, within 19.x.",
    "",
    "```sh",
    "npm install @squonkstack/ui",
    "```",
    "",
    "The components run in the browser and in your framework's server render. They do not require a Node.js version. The setup command (`npx @squonkstack/ui`) and the MCP server (`@squonkstack/ui-mcp`) run on Node and need Node 20.12 or later. Working on this repository needs the version in `.nvmrc`. Publishing uses semantic-release, which needs Node `^22.14.0 || >=24.10.0`; that range is release tooling, not a requirement for apps.",
    "",
    "At the app root, load the fonts and the stylesheet once and mount the provider:",
    "",
    "```tsx",
    'import { Button } from "@squonkstack/ui/button";',
    'import "@squonkstack/ui/fonts.css";',
    'import "@squonkstack/ui/styles.css";',
    'import { SquonkThemeProvider } from "@squonkstack/ui/theme-provider";',
    "",
    "export function App() {",
    "  return (",
    '    <SquonkThemeProvider mode="light" withGlobalStyles>',
    "      <Button>Continue</Button>",
    "    </SquonkThemeProvider>",
    "  );",
    "}",
    "```",
    "",
    "`withGlobalStyles` sets the body background, text colour and font. Omit it when the app owns those styles.",
    "",
    "## Coding agents",
    "",
    "The installed package is the source of truth for the version the app has:",
    "",
    "```sh",
    "node -p \"require.resolve('@squonkstack/ui/skill')\"",
    "node -p \"require.resolve('@squonkstack/ui/catalog.json')\"",
    "```",
    "",
    "`npx @squonkstack/ui` installs the library and, unless you pass `--no-mcp`, runs `npx @squonkstack/ui-mcp init` at the same version. That registers the `squonk-ui` MCP server for Claude Code, Codex, VS Code and Cursor, and adds an `@squonkstack/ui` section to `AGENTS.md`. `--yes` accepts the defaults. Claude Desktop's settings are user-wide, so they change only when you pick that agent or pass `--agents claude-desktop`.",
    "",
    "MCP tools: `find_components`, `get_component`, `find_guidance`, `get_guide`, `list_stories`, `get_theme`, `preview_story` (the library's stories with live controls, rendered from the app's installed components), `check_for_updates` and `upgrade_library` (what changed since the installed version, and the upgrade to the latest). Resources use the `squonk-ui://` scheme (`catalog`, `components/{id}`, `guides`, `guides/{id}`).",
    "",
    `Full text of the guides and component guidance: ${site}llms-full.txt`,
    "",
  ].join("\n");
}

/** The short index: install, MCP, guides and one line per component. */
export function llmsIndex(catalog, guides, site = SITE) {
  const links = linkMaps(catalog, guides, site);
  const guideLines = (guides.guides ?? []).map((guide) => {
    const summary = firstSentence(guide.summary);
    return `- [${guide.title}](${links.guides.get(guide.id)}): ${summary}`;
  });
  const componentLines = (catalog.components ?? []).map((component) => {
    const summary = firstSentence(component.purpose);
    return `- [${component.title}](${links.components.get(component.id)}) (\`@squonkstack/ui/${component.id}\`): ${summary}`;
  });
  return [
    overview(site),
    "## Guides",
    "",
    ...guideLines,
    "",
    "## Components",
    "",
    ...componentLines,
    "",
  ].join("\n");
}

/** Guides and component guidance inlined, with public docs links. */
export function llmsFull(catalog, guides, site = SITE) {
  const links = linkMaps(catalog, guides, site);
  const rewrite = (text) => publicLinks(text, links, site);
  const guideBlocks = (guides.guides ?? []).map((guide) => {
    return [
      `# ${guide.title}`,
      "",
      `Section: ${guide.section}`,
      `Docs: ${links.guides.get(guide.id)}`,
      "",
      rewrite(guide.text).trim(),
      "",
    ].join("\n");
  });
  const componentBlocks = (catalog.components ?? []).map((component) => {
    const guidance = Object.entries(component.guidance ?? {})
      .map(([heading, body]) => `## ${heading}\n\n${rewrite(body).trim()}`)
      .join("\n\n");
    return [
      `# ${component.title}`,
      "",
      `Entry: \`@squonkstack/ui/${component.id}\``,
      `Docs: ${links.components.get(component.id)}`,
      "",
      rewrite(component.purpose).trim(),
      "",
      guidance,
      "",
    ].join("\n");
  });
  return [
    overview(site).trimEnd(),
    "",
    "# Guides",
    "",
    ...guideBlocks,
    "# Components",
    "",
    ...componentBlocks,
  ].join("\n");
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(import.meta.dirname, "..");
  const dir = resolve(root, process.argv[2] ?? "storybook-static");
  const catalog = JSON.parse(
    await readFile(resolve(root, "public/design-catalog.json"), "utf8")
  );
  const guides = JSON.parse(
    await readFile(resolve(root, "public/design-guides.json"), "utf8")
  );
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, "llms.txt"), llmsIndex(catalog, guides));
  await writeFile(resolve(dir, "llms-full.txt"), llmsFull(catalog, guides));
}
