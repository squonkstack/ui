import type { Meta, StoryObj } from "@storybook/react";
import { DropdownMenu, type DropdownMenuEntry } from "./dropdown-menu";
import { Avatar } from "../avatar/avatar";
import { Button } from "../button/button";

const meta: Meta<typeof DropdownMenu> = {
  title: "Components/Actions/Dropdown Menu",
  // Keeps the URL from before components were grouped by job.
  id: "functional-dropdown-menu",
  component: DropdownMenu,
  argTypes: {
    align: { control: "radio", options: ["start", "end"] },
    triggerVariant: { control: "radio", options: ["plain", "icon"] },
    iconVariant: { control: "radio", options: ["ghost", "secondary"], if: { arg: "triggerVariant", eq: "icon" } },
    disabled: { control: "boolean" },
    triggerLabel: { control: "text" },
    trigger: { control: false },
    items: { control: false },
    open: { control: false },
    defaultOpen: { control: "boolean" },
    onOpenChange: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof DropdownMenu>;

const accountItems: DropdownMenuEntry[] = [
  { key: "settings", label: "Settings" },
  { key: "billing", label: "Billing" },
  "separator",
  { key: "sign-out", label: "Sign out", tone: "danger" },
];

export const Default: Story = {
  args: {
    trigger: <Button as="span">Account ▾</Button>,
    items: accountItems,
  },
};

export const Open: Story = {
  args: {
    trigger: <Button as="span">Account ▾</Button>,
    items: accountItems,
    defaultOpen: true,
  },
};

export const AlignEnd: Story = {
  args: {
    trigger: <Button as="span">Account ▾</Button>,
    items: accountItems,
    align: "end",
    defaultOpen: true,
  },
  render: (args) => (
    <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <DropdownMenu {...args} />
    </div>
  ),
};

export const AvatarTrigger: Story = {
  args: {
    trigger: <Avatar name="Ada Lovelace" />,
    triggerLabel: "Account menu",
    items: accountItems,
    align: "end",
    defaultOpen: true,
  },
  render: (args) => (
    <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <DropdownMenu {...args} />
    </div>
  ),
};

export const WithDisabledItem: Story = {
  args: {
    trigger: <Button as="span">Actions ▾</Button>,
    items: [
      { key: "edit", label: "Edit" },
      { key: "duplicate", label: "Duplicate", disabled: true },
      "separator",
      { key: "delete", label: "Delete", tone: "danger" },
    ],
    defaultOpen: true,
  },
};

export const DisabledTrigger: Story = {
  args: {
    trigger: <Button as="span">Account ▾</Button>,
    items: accountItems,
    disabled: true,
  },
};

/** The "…" beside a row: an `IconButton`, so it matches the ones next to it. */
export const IconTrigger: Story = {
  args: { triggerVariant: "icon", triggerLabel: "More for statement 1042", items: accountItems },
};

/** The "…" that ends a row of buttons: outlined and as tall as they are. */
export const IconTriggerBesideButtons: Story = {
  args: { triggerVariant: "icon", iconVariant: "secondary", triggerLabel: "More for Winter newsletter", align: "end", items: [
    { key: "rename", label: "Rename" },
    { key: "versions", label: "Versions" },
    "separator",
    { key: "delete", label: "Delete", tone: "danger" },
  ] },
  render: (args) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--squonk-spacing-xs)" }}>
      <Button variant="secondary">Share</Button>
      <Button variant="primary">Publish</Button>
      <DropdownMenu {...args} />
    </div>
  ),
};

/** Small choices side by side, and a few quiet words at the end of an entry. */
export const RowsAndHints: Story = {
  args: {
    trigger: <Button as="span">Message ▾</Button>,
    defaultOpen: true,
    items: [
      { key: "react", label: "React", row: [
        { key: "up", label: "Thumbs up", icon: "👍", selected: true },
        { key: "heart", label: "Heart", icon: "❤️", selected: false },
        { key: "party", label: "Party", icon: "🎉", selected: false },
      ] },
      "separator",
      { key: "copy", label: "Copy", hint: "Ctrl C" },
      { key: "branch", label: "Start a thread", hint: "Keeps this one" },
    ],
  },
};
