import type { Meta, StoryObj } from "@storybook/react";
import { CodeBlock } from "./code-block";

const JSON_CODE = `{
  "name": "Garden lights",
  "on": "sunset",
  "off": "23:00"
}`;

const meta: Meta<typeof CodeBlock> = {
  title: "Components/Text and icons/Code Block",
  component: CodeBlock,
  args: { code: JSON_CODE, language: "JSON", copy: true, wrap: false },
  argTypes: {
    code: { control: "text" },
    language: { control: "text" },
    copy: { control: "boolean" },
    wrap: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof CodeBlock>;

export const Default: Story = {};

const LOG = "2026-04-12 07:02:11 lights: sunset is 18:04 today, so the garden lights turn on at 18:04 and off at 23:00, unless someone turns them off first";

/** Long lines scroll sideways, so code keeps its shape. */
export const LongLines: Story = { args: { code: LOG, language: "Log" } };

/** `wrap` folds them instead, for logs and messages. */
export const Wrapped: Story = { args: { code: LOG, language: "Log", wrap: true } };

/** Without the button, for a few characters nobody takes away. */
export const WithoutCopy: Story = { args: { code: "npm run dev", language: "Shell", copy: false } };
