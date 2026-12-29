import remarkGfm from "remark-gfm";
import { mergeConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: [
    "../src/introduction.mdx",
    "../src/changelog.mdx",
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
  ],

  // The sidebar's order. Storybook reads this from main, not preview.
  storySorts: [
    {
      order: [
        "Get started",
        ["Introduction", "Getting started", "Working with your agent"],
        "Foundations",
        ["Overview", "Colour", "Typography", "Space and layout", "Shape and elevation", "Motion", "Icons", "Accessibility", "Accessibility report", "Theme", "Purpose tokens", "*"],
        "Patterns",
        [
          "Overview",
          "Choosing components",
          "Page layouts and app shells",
          "Writing for the interface",
          "Density and registers",
          "Forms",
          ["Overview", "The basics", "Validation", "Server errors", "Conditional and repeating fields", "Multi-step forms", "Custom fields", "Examples"],
          "Labels, help and validation",
          "Switches, checkboxes and saving",
          "Choosing a selection control",
          "Settings and preferences",
          "Labels: Badge or Tag",
          "Cards and landing sections",
          "Illustrations, icons and images",
          "Toasts, alerts and dialogs",
          "Loading and progress",
          "Empty and error states",
          "Onboarding and first run",
          "Destructive actions",
          "Overlays and disclosures",
          "Menus and commands",
          "Focus management",
          "App navigation",
          "QR handoff",
          "Printing",
          "Pages without React",
          "Lists, tables and cards",
          "Search, filtering and sorting",
          "Tables and grids",
          "Dashboards and summaries",
          "Data visualization",
          "*",
        ],
        "Components",
        ["Overview", "Actions", "Inputs", "Feedback", "Overlays", "Navigation", "Data display", "Text and icons", "Layout", ["Page structure", "Surfaces", "Stacks and grids"], "Theme and motion", "*"],
        "Examples",
        "Contributing",
        ["Developing the library", "Change log", "*"],
      ],
    },
  ],

  addons: [
    {
      // MDX3 needs remark-gfm or markdown tables render as literal pipe-text.
      name: "@storybook/addon-docs",
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
    "@storybook/addon-onboarding",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  async viteFinal(config) {
    return mergeConfig(config, {
      resolve: { extensions: [".js", ".jsx", ".ts", ".tsx", ".mdx", ".md"] },
      plugins: [tsconfigPaths()],
      // Library class names start with squonk_ (as in the package build), which
      // the docs prose rules in preview.tsx use to leave components alone.
      css: { modules: { generateScopedName: "squonk_[local]_[hash:base64:5]" } },
      server: {
        host: "0.0.0.0",
        ...(process.env.STORYBOOK_HMR_HOST ? { hmr: { host: process.env.STORYBOOK_HMR_HOST } } : {}),
      },
    });
  },
};

export default config;
