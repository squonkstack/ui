import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findComponents, getComponent, type Catalog } from "../src/catalog.ts";

const catalog: Catalog = {
  components: [
    { id: "modal", kind: "component", title: "Modal", importPath: "@squonkstack/ui/modal", exports: ["Modal", "ConfirmModal"], purpose: "A dialog. Use it to confirm.", patterns: [{ id: "modal-confirmation" }], hashes: {} },
    { id: "alert", kind: "component", title: "Alert", importPath: "@squonkstack/ui/alert", exports: ["Alert"], purpose: "A status message you confirm later." },
  ],
  recipes: [{ id: "log-a-sighting", kind: "composition-recipe", title: "Log a Sighting", purpose: "A sighting report." }],
};

describe("findComponents", () => {
  it("ranks name matches above purpose matches", () => {
    expect(findComponents(catalog, "confirm").map((c) => c.id)).toEqual(["modal", "alert"]);
  });

  it("lists everything without a query, with one-sentence purposes", () => {
    const all = findComponents(catalog);
    expect(all).toHaveLength(2);
    expect(all[0].purpose).toBe("A dialog.");
  });
});

describe("getComponent", () => {
  it("finds by id, title or export and drops CI-only fields", () => {
    expect(getComponent(catalog, "ConfirmModal")?.id).toBe("modal");
    expect(getComponent(catalog, "log a sighting")?.id).toBe("log-a-sighting");
    expect(getComponent(catalog, "modal")).not.toHaveProperty("hashes");
    expect(getComponent(catalog, "nope")).toBeUndefined();
  });
});

describe("parts of a component", () => {
  // The catalog this repository ships, so the search words in the source are what is tested.
  const shipped = JSON.parse(readFileSync(new URL("../../../public/design-catalog.json", import.meta.url), "utf8")) as Catalog;
  const top = (query: string) => findComponents(shipped, query)[0];

  it.each([
    ["loading border", "Motion.Orbit"],
    ["AI loading border style", "Motion.Orbit"],
    ["AI working", "Motion.Orbit"],
    ["Motion.Orbit", "Motion.Orbit"],
    ["shimmer text", "Motion.Glimmer"],
    ["glimmer", "Motion.Glimmer"],
  ])("finds the part for %s", (query, part) => {
    expect(top(query).id).toBe("motion");
    expect(top(query).members?.map((m) => m.name)).toContain(part);
  });

  it("doesn't put Motion ahead of the components for an ordinary search", () => {
    for (const query of ["loading", "border", "text", "card", "progress", "loading placeholder", "page layout", "layout", "count", "collapse"]) expect(top(query).id, query).not.toBe("motion");
  });

  it("names no parts when none match", () => {
    expect(findComponents(shipped, "motion")[0]).not.toHaveProperty("members");
  });

  it("gets the component by a part's name, after any exact match", () => {
    expect(getComponent(shipped, "Motion.Orbit")?.id).toBe("motion");
    expect(getComponent(shipped, "glimmer")?.id).toBe("motion");
    expect(getComponent(shipped, "motion")?.members?.find((m) => m.name === "Motion.Orbit")?.purpose).toMatch(/work is under way inside it/);
  });
});
