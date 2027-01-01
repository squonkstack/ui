// ESLint rules for apps built with @squonkstack/ui. They catch the mistakes coding
// agents (and people) make most: rebuilding a control the library has, reaching
// into the package's internals, and hard-coding colours the theme owns.
//
//   import squonkUi from "@squonkstack/ui/eslint";
//   export default [...squonkUi.configs.recommended, /* your config */];

/** Native elements the library replaces, and what to use instead. */
const REPLACEMENTS = {
  button: "Button (@squonkstack/ui/button) or IconButton (@squonkstack/ui/icon-button)",
  input: "TextField, Checkbox, Radio or Switch from @squonkstack/ui",
  select: "Select (@squonkstack/ui/select)",
  textarea: "Textarea (@squonkstack/ui/textarea)",
  dialog: "Modal or Drawer from @squonkstack/ui",
  a: "Link (@squonkstack/ui/link)",
};

const COLOR = /#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i;

const preferComponents = {
  meta: {
    type: "suggestion",
    docs: { description: "Use @squonkstack/ui components instead of the native elements they replace." },
    schema: [{ type: "object", properties: { allow: { type: "array", items: { type: "string" } } }, additionalProperties: false }],
    messages: { replace: "Use {{replacement}} instead of <{{element}}>. Library components carry the theme, states and accessibility." },
  },
  create(context) {
    const allow = new Set(context.options[0]?.allow ?? []);
    return {
      JSXOpeningElement(node) {
        const element = node.name.type === "JSXIdentifier" ? node.name.name : undefined;
        if (!element || allow.has(element) || !Object.hasOwn(REPLACEMENTS, element)) return;
        // <input type="hidden"> and <input type="file"> have no library equivalent.
        if (element === "input") {
          const type = node.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === "type");
          if (type?.value?.type === "Literal" && ["hidden", "file"].includes(type.value.value)) return;
        }
        context.report({ node, messageId: "replace", data: { element, replacement: REPLACEMENTS[element] } });
      },
    };
  },
};

const noInternalImports = {
  meta: {
    type: "problem",
    docs: { description: "Import @squonkstack/ui from its public entry points, not its build output or the libraries under it." },
    schema: [],
    messages: {
      internal: "Import from a public @squonkstack/ui entry point (e.g. @squonkstack/ui/button), not {{source}}. Internal paths change without notice.",
      underlying: "@squonkstack/ui wraps {{source}}. Use the library's component so theme and behaviour stay consistent.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== "string") return;
        if (/^@squonkstack\/ui\/(dist|src)\//.test(source)) context.report({ node, messageId: "internal", data: { source } });
        else if (source === "react-aria-components" || source.startsWith("@ark-ui/")) context.report({ node, messageId: "underlying", data: { source } });
      },
    };
  },
};

const noColorLiterals = {
  meta: {
    type: "suggestion",
    docs: { description: "Take colours from the theme, not literals in inline styles." },
    schema: [],
    messages: { literal: "Colour literal in an inline style. Use a theme token (var(--squonk-…)) or a component's tone or variant prop." },
  },
  create(context) {
    return {
      "JSXAttribute[name.name='style'] Literal"(node) {
        if (typeof node.value === "string" && COLOR.test(node.value)) context.report({ node, messageId: "literal" });
      },
      "JSXAttribute[name.name='style'] TemplateElement"(node) {
        if (COLOR.test(node.value.raw)) context.report({ node, messageId: "literal" });
      },
    };
  },
};

/** The text a JSX attribute holds when it is written out in place. */
const writtenText = (value) => {
  const node = value?.type === "JSXExpressionContainer" ? value.expression : value;
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  return node?.type === "TemplateLiteral" ? "text" : undefined;
};

const menuTrigger = {
  meta: {
    type: "suggestion",
    docs: { description: "Give a DropdownMenu a trigger that looks like a button." },
    schema: [],
    messages: {
      text: 'Text alone in `trigger` is drawn as plain words, not as a button. For a "…" menu use triggerVariant="icon" (with iconVariant="secondary" beside buttons); for words use trigger={<Button as="span">…</Button>}.',
      icon: 'A bare icon in `trigger` has no button around it. Add triggerVariant="icon", which draws an IconButton.',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "DropdownMenu") return;
        const attribute = (name) => node.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === name);
        const trigger = attribute("trigger");
        const variant = attribute("triggerVariant");
        // A variant worked out while the app runs may well be "icon".
        if (!trigger || (variant && writtenText(variant.value) !== "plain")) return;
        const shown = trigger.value?.type === "JSXExpressionContainer" ? trigger.value.expression : trigger.value;
        if (writtenText(trigger.value) !== undefined) context.report({ node: trigger, messageId: "text" });
        else if (shown?.type === "JSXElement" && shown.openingElement.name.type === "JSXIdentifier" && /Icon$/.test(shown.openingElement.name.name)) {
          context.report({ node: trigger, messageId: "icon" });
        }
      },
    };
  },
};

const plugin = {
  meta: { name: "@squonkstack/ui" },
  rules: {
    "prefer-components": preferComponents,
    "no-internal-imports": noInternalImports,
    "no-color-literals": noColorLiterals,
    "menu-trigger": menuTrigger,
  },
  configs: {},
};

plugin.configs.recommended = [
  {
    name: "@squonkstack/ui/recommended",
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts}"],
    plugins: { "@squonkstack/ui": plugin },
    rules: {
      "@squonkstack/ui/prefer-components": "warn",
      "@squonkstack/ui/no-internal-imports": "error",
      "@squonkstack/ui/no-color-literals": "warn",
      "@squonkstack/ui/menu-trigger": "warn",
    },
  },
];

export default plugin;
