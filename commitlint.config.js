export default {
  extends: ["@commitlint/config-conventional"],
  // Dependabot's subjects can't be configured: "Bump" or "bump", and a
  // grouped update's header runs past our 72 characters. Its other
  // conventions match ours.
  ignores: [(message) => /^chore\(deps(-dev)?\): bump /i.test(message)],
  rules: {
    "scope-enum": [
      1,
      "always",
      [
        "theme",
        "button",
        "text-field",
        "page",
        "card",
        "qr-code",
        "generator",
        "release",
        "storybook",
        "playwright",
        "rollup",
        "husky",
        "eslint",
        "docs",
        "components",
        "utils",
        "types",
        "deps",
        "deps-dev",
        "ci",
        "mcp",
        "ui-mcp",
        "skill",
      ],
    ],
    "header-max-length": [2, "always", 72],
    "body-max-line-length": [1, "always", 100],
  },
};
