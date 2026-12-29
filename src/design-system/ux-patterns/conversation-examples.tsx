// The live example for the Conversations page: a small assistant that answers
// with canned words, so every part has something to do.
import React from "react";
import {
  ActivityLine,
  ActivityList,
  Attachment,
  AttachmentGroup,
  Avatar,
  CheckIcon,
  CopyIcon,
  FileDropArea,
  Message,
  MessageComposer,
  MessageGroup,
  MessageList,
  Prose,
  QuoteIcon,
  SearchIcon,
  Spinner,
  type MessageListActions,
} from "../../components";

interface Said {
  id: number;
  from: "self" | "other";
  text: string;
  files?: string[];
}

const START: Said[] = [
  { id: 1, from: "self", text: "Which train gets me to Napier before three on Friday?" },
  { id: 2, from: "other", text: "The 9:05 from Wellington. It gets in at 2:20 and you don't have to change." },
];

/** A whole conversation: messages, the work between them, files and the box to write in. */
export function ConversationExample() {
  const [said, setSaid] = React.useState(START);
  const [text, setText] = React.useState("");
  const [files, setFiles] = React.useState<string[]>([]);
  const [working, setWorking] = React.useState(false);
  const list = React.useRef<MessageListActions>(null);
  const answer = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(answer.current), []);

  const add = (added: File[]) => setFiles((now) => [...new Set([...now, ...added.map((file) => file.name)])]);
  const say = (message: Omit<Said, "id">) => setSaid((now) => [...now, { ...message, id: now.length + 1 }]);
  const send = () => {
    say({ from: "self", text: text.trim(), files });
    setText("");
    setFiles([]);
    setWorking(true);
    list.current?.scrollToEnd({ smooth: true });
    answer.current = window.setTimeout(() => {
      setWorking(false);
      say({ from: "other", text: "I've added that to your trip." });
    }, 2500);
  };

  return (
    <FileDropArea onFiles={add} style={{ display: "flex", flexDirection: "column", height: 460 }}>
      <MessageList label="Conversation with the trip planner" actionsRef={list}>
        <MessageGroup label="Today">
          {said.map((m) => (
            <Message
              key={m.id}
              from={m.from}
              author={m.from === "self" ? "You" : "Trip planner"}
              avatar={m.from === "other" ? <Avatar name="Trip planner" shape="rounded" /> : undefined}
              attachments={m.files?.length ? (
                <AttachmentGroup label="Files" align={m.from === "self" ? "end" : "start"}>
                  {m.files.map((name) => <Attachment key={name} name={name} />)}
                </AttachmentGroup>
              ) : undefined}
              actions={[{ key: "copy", label: "Copy", icon: <CopyIcon />, onSelect: () => void navigator.clipboard?.writeText(m.text) }]}
              menu={[{ key: "quote", label: "Quote in reply", icon: <QuoteIcon />, onSelect: () => setText(`> ${m.text}\n\n`) }]}
            >
              {m.from === "other" ? <Prose density="message"><p>{m.text}</p></Prose> : m.text}
            </Message>
          ))}
          <ActivityLine
            key="work"
            start={working ? <Spinner label="Working" /> : <CheckIcon />}
            label={working ? "Working on it" : "Looked up the trains"}
          >
            <ActivityList label="Steps">
              <ActivityLine start={<SearchIcon />} label="Searched the timetable" detail="Wellington to Napier, Friday" />
            </ActivityList>
          </ActivityLine>
        </MessageGroup>
      </MessageList>
      <div style={{ padding: "var(--squonk-roles-space-grouped)" }}>
        <MessageComposer
          label="Message the trip planner"
          value={text}
          onChange={setText}
          onSend={send}
          onFiles={add}
          onStop={working ? () => { window.clearTimeout(answer.current); setWorking(false); } : undefined}
          attachments={files.length > 0 ? (
            <AttachmentGroup label="Files to send">
              {files.map((name) => (
                <Attachment key={name} variant="card" name={name} onRemove={() => setFiles((now) => now.filter((n) => n !== name))} />
              ))}
            </AttachmentGroup>
          ) : undefined}
        />
      </div>
    </FileDropArea>
  );
}
