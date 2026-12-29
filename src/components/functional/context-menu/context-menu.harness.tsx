import React from "react";
import { Card } from "../../layout/card/card";
import { Text } from "../../functional-primitive/text/text";
import { CopyIcon, DownloadIcon, EditIcon } from "../../functional-primitive/icon/icon";
import { NavList } from "../nav-list/nav-list";
import { ContextMenu } from "./context-menu";

/** A note with a menu, a file inside it that adds to the menu, a link that keeps the browser's own, and a second note. */
export function ContextMenuHarness({ onChoose, disabled = false, empty = false }: { onChoose?: (key: string) => void; disabled?: boolean; empty?: boolean }) {
  const [log, setLog] = React.useState("");
  const choose = (key: string) => { setLog(key); onChoose?.(key); };
  return (
    <div style={{ display: "grid", gap: 24, inlineSize: 320, padding: 16 }}>
      <ContextMenu
        label="Note from Aroha"
        disabled={disabled}
        items={(target) => (empty ? [] : [
          { key: "react", label: "React", row: [
            { key: "up", label: "Thumbs up", icon: "+1", selected: true, onSelect: () => choose("up") },
            { key: "down", label: "Thumbs down", icon: "-1", selected: false, onSelect: () => choose("down") },
          ] },
          "separator",
          ...(target.closest("[data-file]") ? [{ key: "download", label: "Download", icon: <DownloadIcon />, onSelect: () => choose("download") }] : []),
          { key: "edit", label: "Edit", icon: <EditIcon />, onSelect: () => choose("edit") },
          { key: "copy", label: "Copy", icon: <CopyIcon />, hint: "As text", onSelect: () => choose("copy") },
        ])}
      >
        <Card>
          <Text>The gate sticks after rain.</Text>
          <button type="button" data-file="gate.jpg" style={{ blockSize: 48 }}>gate.jpg</button>
          <a href="#gate">The gate job</a>
        </Card>
      </ContextMenu>
      <ContextMenu label="Note from Sione" items={[{ key: "second", label: "Edit the second", onSelect: () => choose("second") }]}>
        <Card><Text>I can bring the drill.</Text></Card>
      </ContextMenu>
      <output aria-label="Chosen">{log}</output>
    </div>
  );
}

/** A list of links with one menu over all of them. */
export function ContextMenuListHarness() {
  return (
    <ContextMenu
      label="Thread"
      coverLinks
      items={(target) => {
        const id = target.closest<HTMLElement>("[data-item]")?.dataset.item;
        return id ? [{ key: "rename", label: `Rename ${id}` }] : [];
      }}
    >
      <NavList label="Threads" items={[{ id: "trip", label: "Trip", href: "#trip" }, { id: "hut", label: "Hut", href: "#hut" }]} />
    </ContextMenu>
  );
}
