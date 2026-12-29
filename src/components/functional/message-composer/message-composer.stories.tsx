import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { MicrophoneIcon } from "../../functional-primitive/icon/icon";
import { Attachment, AttachmentGroup } from "../attachment/attachment";
import { Badge } from "../badge/badge";
import { IconButton } from "../icon-button/icon-button";
import { MessageComposer, type MessageComposerProps } from "./message-composer";

/** Keeps the words, as an app would. */
function Stateful(args: MessageComposerProps) {
  const [value, setValue] = React.useState(args.value);
  return <MessageComposer {...args} value={value} onChange={setValue} onSend={() => { args.onSend(); setValue(""); }} />;
}

const meta: Meta<typeof MessageComposer> = {
  title: "Components/Conversation/Message Composer",
  component: MessageComposer,
  args: { label: "Message Aroha", value: "", sending: false, stopping: false, disabled: false, sendOnEnter: "auto", sendLabel: "Send" },
  argTypes: {
    label: { control: "text" },
    placeholder: { control: "text" },
    sendLabel: { control: "text" },
    blocked: { control: "text" },
    error: { control: "text" },
    maxLength: { control: "number" },
    sendOnEnter: { control: "radio", options: ["auto", "always", "never"] },
    sending: { control: "boolean" },
    stopping: { control: "boolean" },
    disabled: { control: "boolean" },
    value: { control: false },
    onChange: { control: false },
    onSend: { action: "send" },
    onFiles: { action: "files" },
    onStop: { control: false },
    attachments: { control: false },
    header: { control: false },
    start: { control: false },
    end: { control: false },
    idleAction: { control: false },
    inputRef: { control: false },
  },
  render: (args) => <Stateful {...args} />,
  decorators: [(Story) => <div style={{ boxSizing: "border-box", width: 640, maxWidth: "100%", padding: 16 }}><Story /></div>],
};

export default meta;
type Story = StoryObj<typeof MessageComposer>;

export const Default: Story = {};

/** Something else in the send button's place until there is something to send. */
export const WithIdleAction: Story = {
  args: { idleAction: <IconButton icon={<MicrophoneIcon />} label="Talk instead" variant="primary" lift={false} /> },
};

/** Files on their way in, and why it can't go yet: press send to hear it. */
export const WithFiles: Story = {
  args: {
    value: "Here are the photos from the hut.",
    blocked: "Send when the photo is in",
    attachments: (
      <AttachmentGroup label="Files to send">
        <Attachment variant="card" name="Hut booking.pdf" detail="840 KB" onRemove={() => {}} />
        <Attachment variant="card" name="Lake.jpg" progress={0.4} onRemove={() => {}} />
      </AttachmentGroup>
    ),
  },
};

/** While an assistant works: write on, or stop it. */
export const WithStop: Story = { args: { value: "And check the weather", onStop: () => {} } };

/** Who it goes to, over the words. */
export const WithHeader: Story = { args: { header: <Badge>To the trip planner</Badge> } };

export const Sending: Story = { args: { sending: true } };

export const WithError: Story = { args: { value: "See you at eight.", error: "That didn't send. Check your connection and try again." } };

/** The number left shows as it runs out. */
export const NearTheLimit: Story = { args: { value: "Bring a torch, firewood and the blue key.", maxLength: 45 } };

export const Disabled: Story = { args: { disabled: true, placeholder: "Aroha is away until Monday" } };
