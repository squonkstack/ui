import React from "react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { CopyIcon, EditIcon, SmileIcon, VolumeIcon } from "../../functional-primitive/icon/icon";
import { Prose } from "../../functional-primitive/prose/prose";
import { Attachment, AttachmentGroup } from "../attachment/attachment";
import { Avatar } from "../avatar/avatar";
import { Message } from "./message";

function Frame({ children }: { children: React.ReactNode }) {
  const scope = useThemeCssVars();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, inlineSize: 480, maxInlineSize: "100%", boxSizing: "border-box", padding: 24, background: "var(--squonk-roles-color-page)", ...scope.style }}>
      {scope.provide(children)}
    </div>
  );
}

/** Two messages: one from Aroha with everything on it, one of the reader's own. */
export function MessageHarness({ mode = "light", listening = false, onChoose, onReact }: {
  mode?: "light" | "dark"; listening?: boolean; onChoose?: (key: string) => void; onReact?: (key: string) => void;
}) {
  const item = (key: string, label: string) => ({ key, label, onSelect: () => onChoose?.(key) });
  return (
    <SquonkThemeProvider mode={mode}>
      <Frame>
        <Message
          author="Aroha" avatar={<Avatar name="Aroha" />} time={<time>9:14 am</time>}
          reactions={[
            { key: "up", icon: "+1", label: "Thumbs up, from you and Priya", count: 2, selected: true },
            { key: "heart", icon: "<3", label: "Heart, from Priya", count: 1 },
          ]}
          onReact={onReact}
          actions={[
            { key: "listen", label: "Listen", icon: <VolumeIcon />, pressed: listening, onSelect: () => onChoose?.("listen") },
            { key: "react", label: "React", icon: <SmileIcon />, onSelect: () => onChoose?.("react") },
            { key: "copy", label: "Copy", icon: <CopyIcon />, onSelect: () => onChoose?.("copy") },
          ]}
          menu={(target) => [...(target.closest("[data-file]") ? [item("download", "Download")] : []), item("quote", "Quote in reply")]}
          attachments={<AttachmentGroup label="Files"><Attachment data-file="hut.pdf" name="hut.pdf" detail="840 KB" onOpen={() => {}} /></AttachmentGroup>}
        >
          <Prose density="message"><p>The hut is ours from Friday. Two things to bring:</p><ul><li>Firewood</li><li>The <code>blue</code> key</li></ul></Prose>
        </Message>
        <Message from="self" author="You" time={<time>9:16 am</time>} menu={[item("edit", "Edit")]}>{"I'll bring both.\nSee you at eight."}</Message>
      </Frame>
    </SquonkThemeProvider>
  );
}

/** A long message of the reader's own, folded. */
export function FoldedMessageHarness({ lines = 40 }: { lines?: number }) {
  return (
    <Frame>
      <Message from="self" author="You" fold>{Array.from({ length: lines }, (_, i) => `Line ${i + 1}`).join("\n")}</Message>
    </Frame>
  );
}

/** Files sent with no words: the bar comes down over a very short message. */
export function FilesOnlyMessageHarness() {
  const [opened, setOpened] = React.useState(false);
  return (
    <div style={{ padding: 48, display: "flex", flexDirection: "column" }}>
      <Message
        from="self"
        author="You"
        attachments={<AttachmentGroup label="Files"><Attachment name="hut.pdf" detail="840 KB" onOpen={() => setOpened(true)} /></AttachmentGroup>}
        actions={[
          { key: "react", label: "React", icon: <SmileIcon />, onSelect: () => {} },
          { key: "copy", label: "Copy", icon: <CopyIcon />, onSelect: () => {} },
          { key: "edit", label: "Edit", icon: <EditIcon />, onSelect: () => {} },
        ]}
      />
      {opened ? <p>Opened</p> : null}
    </div>
  );
}
