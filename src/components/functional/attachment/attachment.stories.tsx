import type { Meta, StoryObj } from "@storybook/react";
import { DocumentIcon, FileIcon } from "../../functional-primitive/icon/icon";
import { Attachment, AttachmentGroup } from "./attachment";

/** A small drawing, so the stories need no network. */
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220"><rect width="320" height="220" fill="#8ecae6"/><path d="M0 150 90 70l70 60 60-45 100 80v55H0z" fill="#2a6f4e"/><circle cx="255" cy="52" r="24" fill="#ffd166"/></svg>')}`;

const meta: Meta<typeof Attachment> = {
  title: "Components/Conversation/Attachment",
  component: Attachment,
  args: { name: "Trip notes.pdf", detail: "840 KB", variant: "line", icon: <DocumentIcon /> },
  argTypes: {
    name: { control: "text" },
    detail: { control: "text" },
    variant: { control: "radio", options: ["line", "card", "picture"] },
    progress: { control: { type: "range", min: 0, max: 1, step: 0.05 } },
    error: { control: "text" },
    icon: { control: false },
    preview: { control: false },
    onOpen: { control: false },
    onRetry: { control: false },
    onRemove: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Attachment>;

/** One line, for a file that was sent. */
export const Line: Story = { args: { onOpen: () => {} } };

/** A small picture and two lines, for a file being added. */
export const CardVariant: Story = { name: "Card", args: { variant: "card", name: "Lake.jpg", detail: "2.4 MB", preview: PHOTO, onRemove: () => {} } };

/** The image itself. */
export const Picture: Story = { args: { variant: "picture", name: "The lake from the hut", preview: PHOTO, onOpen: () => {} } };

/** On its way in: the bar shows how far. */
export const Uploading: Story = { args: { variant: "card", name: "Lake.jpg", detail: undefined, preview: PHOTO, progress: 0.4, onRemove: () => {} } };

/** It says why and offers another try. */
export const Failed: Story = { args: { variant: "card", name: "Whole trip.mp4", error: "Larger than 20 MB", icon: <FileIcon />, onRetry: () => {}, onRemove: () => {} } };

/** Files side by side, wrapping as they need. */
export const Group: Story = {
  render: () => (
    <AttachmentGroup label="Files">
      <Attachment variant="picture" name="The lake from the hut" preview={PHOTO} onOpen={() => {}} />
      <Attachment variant="picture" name="The lake at dawn" preview={PHOTO} onOpen={() => {}} />
      <Attachment name="Trip notes.pdf" detail="840 KB" icon={<DocumentIcon />} href="#notes" />
    </AttachmentGroup>
  ),
};
