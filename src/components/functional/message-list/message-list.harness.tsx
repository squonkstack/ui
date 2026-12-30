import React from "react";
import { Message } from "../message/message";
import { MessageComposer } from "../message-composer/message-composer";
import { MessageGroup, MessageList, type MessageListActions } from "./message-list";

interface Said { id: number; from: "self" | "other" }

const said = (from: number, to: number): Said[] =>
  Array.from({ length: to - from }, (_, i) => ({ id: from + i, from: (from + i) % 2 ? "self" : "other" }));

/** A conversation that can grow at both ends. Messages are numbered; earlier ones are negative. */
export function MessageListHarness({ count = 30, earlier = 0, onAtEndChange }: { count?: number; earlier?: number; onAtEndChange?: (atEnd: boolean) => void }) {
  const [all, setAll] = React.useState(() => said(0, count));
  const [left, setLeft] = React.useState(earlier);
  const [loading, setLoading] = React.useState(false);
  const [asked, setAsked] = React.useState(0);
  const actions = React.useRef<MessageListActions>(null);
  const add = (from: Said["from"]) => setAll((now) => [...now, { id: (now[now.length - 1]?.id ?? -1) + 1, from }]);
  return (
    <div style={{ display: "flex", flexDirection: "column", blockSize: 420, inlineSize: 380, maxInlineSize: "100%" }}>
      <MessageList
        label="Conversation with Aroha"
        actionsRef={actions}
        empty={<p>Say hello to Aroha</p>}
        loadingEarlier={loading}
        onAtEndChange={onAtEndChange}
        onLoadEarlier={left > 0 ? () => {
          setAsked((n) => n + 1);
          setLoading(true);
          window.setTimeout(() => {
            setAll((now) => [...said(now[0]!.id - 10, now[0]!.id), ...now]);
            setLeft((n) => n - 1);
            setLoading(false);
          }, 150);
        } : undefined}
      >
        {all.length > 0 ? (
          <MessageGroup label="Today">
            {all.map((m) => <Message key={m.id} from={m.from} author={m.from === "self" ? "You" : "Aroha"}>{`Message ${m.id}`}</Message>)}
          </MessageGroup>
        ) : null}
      </MessageList>
      <div>
        <button type="button" onClick={() => add("other")}>Receive</button>
        <button type="button" onClick={() => { add("self"); actions.current?.scrollToEnd(); }}>Send</button>
        <output aria-label="Asked">{asked}</output>
      </div>
    </div>
  );
}

/** A conversation with the box it is written in below it. */
export function ConversationHarness({ draft = "" }: { draft?: string }) {
  const [all, setAll] = React.useState(() => said(0, 30).map((m) => ({ ...m, text: `Message ${m.id}` })));
  const [text, setText] = React.useState(draft);
  return (
    <div style={{ display: "flex", flexDirection: "column", blockSize: 520, inlineSize: 380, maxInlineSize: "100%" }}>
      <MessageList label="Conversation with Aroha">
        <MessageGroup label="Today">
          {all.map((m) => <Message key={m.id} from={m.from} author={m.from === "self" ? "You" : "Aroha"}>{m.text}</Message>)}
        </MessageGroup>
      </MessageList>
      <MessageComposer
        label="Message Aroha"
        sendOnEnter="always"
        value={text}
        onChange={setText}
        onSend={() => { setAll((now) => [...now, { id: now.length, from: "self", text }]); setText(""); }}
      />
    </div>
  );
}
