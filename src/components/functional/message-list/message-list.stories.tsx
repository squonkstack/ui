import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { CheckIcon } from "../../functional-primitive/icon/icon";
import { ActivityLine } from "../activity-line/activity-line";
import { Avatar } from "../avatar/avatar";
import { Button } from "../button/button";
import { EmptyState } from "../../layout/empty-state/empty-state";
import { Message } from "../message/message";
import { MessageComposer } from "../message-composer/message-composer";
import { MessageGroup, MessageList, type MessageListActions } from "./message-list";

const aroha = <Avatar name="Aroha" />;

const YESTERDAY = (
  <MessageGroup label="Yesterday">
    <Message from="self" author="You" time="5:42 pm">Is the hut free this weekend?</Message>
    <Message author="Aroha" avatar={aroha} time="5:43 pm">It is, from Friday. Shall I book it?</Message>
    <Message from="self" author="You" time="5:43 pm">Yes please.</Message>
  </MessageGroup>
);

const TODAY = (
  <MessageGroup label="Today">
    <ActivityLine start={<CheckIcon />} label="Aroha booked the hut" end="9:12 am" />
    <Message author="Aroha" avatar={aroha} time="9:14 am">Done. The hut is ours from Friday. Can you bring firewood, and the blue key from the shed?</Message>
    <Message from="self" author="You" time="9:16 am">I'll bring both. See you at eight.</Message>
  </MessageGroup>
);

const meta: Meta<typeof MessageList> = {
  title: "Components/Conversation/Message List",
  component: MessageList,
  args: { label: "Conversation with Aroha", loadingEarlier: false },
  argTypes: {
    label: { control: "text" },
    loadingEarlier: { control: "boolean" },
    children: { control: false },
    empty: { control: false },
    actionsRef: { control: false },
    onLoadEarlier: { control: false },
    onAtEndChange: { action: "atEndChange" },
  },
  decorators: [(Story) => <div style={{ display: "flex", flexDirection: "column", height: 440 }}><Story /></div>],
};

export default meta;
type Story = StoryObj<typeof MessageList>;

/** Messages by day. It opens at the newest. */
export const Default: Story = { render: (args) => <MessageList {...args}>{YESTERDAY}{TODAY}</MessageList> };

/** Before anything is said. */
export const Empty: Story = {
  render: (args) => <MessageList {...args} empty={<EmptyState title="Say hello to Aroha" body="Ask about the hut, the trip or anything else." />} />,
};

/** Older ones are on their way. */
export const LoadingEarlier: Story = {
  args: { loadingEarlier: true },
  render: (args) => <MessageList {...args} onLoadEarlier={() => {}}>{TODAY}</MessageList>,
};

function Talk({ label }: { label: string }) {
  const [sent, setSent] = React.useState<{ from: "self" | "other"; text: string }[]>([]);
  const [text, setText] = React.useState("");
  const list = React.useRef<MessageListActions>(null);
  return (
    <>
      <MessageList label={label} actionsRef={list}>
        {YESTERDAY}
        {TODAY}
        {sent.map((m, i) => <Message key={i} from={m.from} author={m.from === "self" ? "You" : "Aroha"} avatar={m.from === "other" ? aroha : undefined}>{m.text}</Message>)}
      </MessageList>
      <div style={{ padding: "var(--squonk-roles-space-grouped)" }}>
        <MessageComposer
          label="Message Aroha" value={text} onChange={setText}
          onSend={() => { setSent((now) => [...now, { from: "self", text: text.trim() }]); setText(""); list.current?.scrollToEnd({ smooth: true }); }}
          end={<Button variant="ghost" onClick={() => setSent((now) => [...now, { from: "other", text: "One more thing: bring a torch." }])}>Get a reply</Button>}
        />
      </div>
    </>
  );
}

/** A whole conversation. Scroll up, then get a reply: nothing moves, and a button says one is new. */
export const Conversation: Story = { render: (args) => <Talk label={args.label} /> };
