import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.ts";

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

// The docs list every tool's arguments; this keeps them in step with the server.
describe("tool docs", async () => {
  const { server } = createServer(process.cwd());
  const client = new Client({ name: "docs-test", version: "0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  const { tools } = await client.listTools();

  const pages = {
    "the README": read("../README.md"),
    "Working with your agent": read("../../../src/working-with-your-agent.mdx"),
  };

  it("declares read, destructive, idempotent and open-world hints", () => {
    const lookup = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
    const preview = { ...lookup, readOnlyHint: false };
    const hints = (tool: (typeof tools)[number]) => ({
      readOnlyHint: tool.annotations?.readOnlyHint,
      destructiveHint: tool.annotations?.destructiveHint,
      idempotentHint: tool.annotations?.idempotentHint,
      openWorldHint: tool.annotations?.openWorldHint,
    });
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "check_for_updates",
      "find_components",
      "find_guidance",
      "get_component",
      "get_guide",
      "get_theme",
      "list_stories",
      "preview_story",
      "upgrade_library",
    ]);
    // The update tools reach the npm registry and GitHub; upgrade_library can install.
    const expected: Record<string, typeof lookup> = {
      preview_story: preview,
      check_for_updates: { ...lookup, openWorldHint: true },
      upgrade_library: { ...preview, openWorldHint: true },
    };
    for (const tool of tools) expect(hints(tool), tool.name).toEqual(expected[tool.name] ?? lookup);
  });

  for (const [page, text] of Object.entries(pages)) {
    it(`${page} names every tool and its arguments`, () => {
      for (const tool of tools) {
        const row = text.split("\n").find((line) => line.startsWith(`| \`${tool.name}\``));
        expect(row, `${page} has no row for ${tool.name}`).toBeDefined();
        for (const argument of Object.keys(tool.inputSchema.properties ?? {})) {
          expect(row, `${page}: ${tool.name} doesn't mention ${argument}`).toContain(`\`${argument}`);
        }
      }
    });
  }
});
