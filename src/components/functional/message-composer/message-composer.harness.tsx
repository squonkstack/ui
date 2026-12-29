import React from "react";
import { MicrophoneIcon } from "../../functional-primitive/icon/icon";
import { Attachment, AttachmentGroup } from "../attachment/attachment";
import { IconButton } from "../icon-button/icon-button";
import { MessageComposer, type MessageComposerProps } from "./message-composer";

/** Holds the words and the files, as an app would. */
export function MessageComposerHarness({ initial = "", files: first = [], talk = false, onSent, ...props }: Partial<MessageComposerProps> & {
  initial?: string; files?: string[]; talk?: boolean; onSent?: (text: string) => void;
}) {
  const [text, setText] = React.useState(initial);
  const [files, setFiles] = React.useState(first);
  return (
    <div style={{ inlineSize: 420, maxInlineSize: "100%", padding: 8, boxSizing: "border-box" }}>
      <MessageComposer
        label="Message Aroha"
        {...props}
        value={text}
        onChange={setText}
        onSend={() => { onSent?.(text); setText(""); setFiles([]); }}
        onFiles={(added) => setFiles((now) => [...now, ...added.map((file) => file.name)])}
        idleAction={talk ? <IconButton icon={<MicrophoneIcon />} label="Talk" variant="primary" lift={false} /> : undefined}
        attachments={files.length > 0 ? (
          <AttachmentGroup label="Files to send">
            {files.map((name) => <Attachment key={name} variant="card" name={name} detail="1 KB" onRemove={() => setFiles((now) => now.filter((n) => n !== name))} />)}
          </AttachmentGroup>
        ) : undefined}
      />
    </div>
  );
}
