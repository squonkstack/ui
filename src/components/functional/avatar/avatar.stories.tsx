import type { Meta, StoryObj } from "@storybook/react";
import { Avatar } from "./avatar";
import { AiIcon, UsersIcon } from "../../functional-primitive/icon/icon";
import { Badge } from "../badge/badge";
import { Presentation } from "../../style/presentation/presentation";

const meta: Meta<typeof Avatar> = {
  title: "Components/Data display/Avatar",
  // Keeps the URL from before components were grouped by job.
  id: "functional-avatar",
  component: Avatar,
  argTypes: {
    shape: { control: "radio", options: ["circle", "rounded"] },
  },
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Initials: Story = {
  args: { name: "Ada Lovelace" },
};

export const WithImage: Story = {
  args: {
    name: "Grace Hopper",
    src: "https://i.pravatar.cc/120?img=47",
  },
};

export const Rounded: Story = {
  args: { name: "Linus Torvalds", shape: "rounded" },
};

/** An icon in place of initials, for something that is not a person, in a tone. */
export const IconAndTone: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <Avatar name="Assistant" icon={<AiIcon />} tone="info" shape="rounded" />
      <Avatar name="Design team" icon={<UsersIcon />} tone="success" shape="rounded" />
      <Avatar name="Ada Lovelace" tone="primary" />
    </div>
  ),
};

export const Scale: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <Presentation register="compact">
        <Avatar name="Ada Lovelace" />
      </Presentation>
      <Presentation register="default">
        <Avatar name="Ada Lovelace" />
      </Presentation>
      <Presentation register="large">
        <Avatar name="Ada Lovelace" />
      </Presentation>
      <Presentation register="hero">
        <Avatar name="Ada Lovelace" />
      </Presentation>
    </div>
  ),
};

/** A count on the corner: how many things wait for this person or assistant. It is still, where `Motion.Orbit` moves. */
export const WithMark: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      <Avatar name="Kitchen" icon={<AiIcon />} tone="info" shape="rounded" mark={<Badge tone="warning" variant="count" aria-label="Needs your input on 2 things">2</Badge>} />
      <Presentation register="large">
        <Avatar name="Ada Lovelace" mark={<Badge tone="error" variant="count" aria-label="12 unread">12</Badge>} />
      </Presentation>
    </div>
  ),
};

export const Group: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8 }}>
      <Avatar name="Ada Lovelace" />
      <Avatar name="Grace Hopper" />
      <Avatar name="Margaret Hamilton" />
      <Avatar name="Katherine Johnson" />
    </div>
  ),
};
