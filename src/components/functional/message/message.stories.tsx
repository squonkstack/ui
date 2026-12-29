import type { Meta, StoryObj } from "@storybook/react";
import { CopyIcon, EditIcon, ForkIcon, QuoteIcon, SmileIcon, VolumeIcon } from "../../functional-primitive/icon/icon";
import { Prose } from "../../functional-primitive/prose/prose";
import { Attachment, AttachmentGroup } from "../attachment/attachment";
import { Avatar } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import { Message, type MessageAction } from "./message";

const ACTIONS: MessageAction[] = [
  { key: "listen", label: "Listen", icon: <VolumeIcon />, onSelect: () => {} },
  { key: "react", label: "React", icon: <SmileIcon />, onSelect: () => {} },
  { key: "copy", label: "Copy", icon: <CopyIcon />, onSelect: () => {} },
];

const meta: Meta<typeof Message> = {
  title: "Components/Conversation/Message",
  component: Message,
  args: {
    from: "other",
    author: "Aroha",
    fold: false,
    children: "The hut is ours from Friday. Can you bring firewood?",
    time: <time dateTime="2026-04-12T09:14">9:14 am</time>,
  },
  argTypes: {
    from: { control: "radio", options: ["other", "self"] },
    author: { control: "text" },
    fold: { control: "boolean" },
    pending: { control: "text" },
    children: { control: false },
    avatar: { control: false },
    detail: { control: false },
    time: { control: false },
    attachments: { control: false },
    footer: { control: false },
    actions: { control: false },
    menu: { control: false },
    reactions: { control: false },
    onReact: { action: "react" },
  },
  decorators: [(Story) => <div style={{ display: "flex", flexDirection: "column", boxSizing: "border-box", width: 640, maxWidth: "100%", padding: 16 }}><Story /></div>],
};

export default meta;
type Story = StoryObj<typeof Message>;

/** Someone else's: across the page, under their name. Point at it for the bar. */
export const Other: Story = {
  args: {
    avatar: <Avatar name="Aroha" />,
    actions: ACTIONS,
    menu: [
      { key: "quote", label: "Quote in reply", icon: <QuoteIcon /> },
      { key: "copy", label: "Copy message", icon: <CopyIcon /> },
      "separator",
      { key: "fork", label: "Start a thread from here", icon: <ForkIcon /> },
    ],
  },
};

/** The reader's own: a bubble at the end edge. */
export const Self: Story = {
  args: {
    from: "self", author: "You", children: "I'll bring both.\nSee you at eight.",
    menu: [{ key: "edit", label: "Edit", icon: <EditIcon /> }, { key: "copy", label: "Copy message", icon: <CopyIcon /> }],
  },
};

/** Rendered Markdown goes in `Prose`, set for messages. */
export const Rich: Story = {
  args: {
    avatar: <Avatar name="Aroha" />,
    detail: <Badge>Trip planner</Badge>,
    actions: ACTIONS,
    children: (
      <Prose density="message">
        <p>Two trains get in before three:</p>
        <table><thead><tr><th>Leaves</th><th>Arrives</th><th>Change</th></tr></thead><tbody><tr><td>8:15 am</td><td>1:50 pm</td><td>Palmerston North</td></tr><tr><td>9:05 am</td><td>2:20 pm</td><td>None</td></tr></tbody></table>
        <p>I'd take the <strong>9:05</strong>.</p>
      </Prose>
    ),
  },
};

export const WithFilesAndReactions: Story = {
  args: {
    avatar: <Avatar name="Aroha" />,
    attachments: <AttachmentGroup label="Files"><Attachment name="Hut booking.pdf" detail="840 KB" onOpen={() => {}} /></AttachmentGroup>,
    reactions: [
      { key: "up", icon: "👍", label: "Thumbs up, from you and Priya", count: 2, selected: true },
      { key: "heart", icon: "❤️", label: "Heart, from Priya", count: 1 },
    ],
  },
};

/** `fold` keeps a long one from pushing the rest away. */
export const Folded: Story = {
  args: { from: "self", author: "You", fold: true, children: Array.from({ length: 30 }, (_, i) => `${i + 1}. Something to pack for the hut`).join("\n") },
};

/** On its way: faded, and it says so. */
export const Pending: Story = { args: { from: "self", author: "You", pending: "Sending", children: "On my way." } };
