import type { Meta, StoryObj } from "@storybook/react";
import { CopyButton } from "./copy-button";

const meta: Meta<typeof CopyButton> = {
  title: "Components/Actions/Copy Button",
  component: CopyButton,
  args: { text: "https://example.com/invite/7Q2K", label: "Copy link", copiedLabel: "Copied", variant: "ghost", disabled: false },
  argTypes: {
    text: { control: "text" },
    label: { control: "text" },
    copiedLabel: { control: "text" },
    variant: { control: "radio", options: ["ghost", "secondary", "primary"] },
    disabled: { control: "boolean" },
    onCopied: { action: "copied" },
  },
};

export default meta;
type Story = StoryObj<typeof CopyButton>;

export const Default: Story = {};

export const Secondary: Story = { args: { variant: "secondary" } };

export const Disabled: Story = { args: { disabled: true } };
