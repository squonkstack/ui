import type { Meta, StoryObj } from "@storybook/react";
import { CopyIcon, DeleteIcon, DownloadIcon, EditIcon } from "../../functional-primitive/icon/icon";
import { Text } from "../../functional-primitive/text/text";
import { Card } from "../../layout/card/card";
import { Attachment } from "../attachment/attachment";
import type { DropdownMenuEntry } from "../dropdown-menu/dropdown-menu";
import { NavList } from "../nav-list/nav-list";
import { ContextMenu } from "./context-menu";

const ITEMS: DropdownMenuEntry[] = [
  { key: "edit", label: "Edit", icon: <EditIcon /> },
  { key: "copy", label: "Copy", icon: <CopyIcon /> },
  "separator",
  { key: "delete", label: "Delete", icon: <DeleteIcon />, tone: "danger" },
];

const meta: Meta<typeof ContextMenu> = {
  title: "Components/Actions/Context Menu",
  component: ContextMenu,
  args: { label: "Note from Aroha", items: ITEMS, disabled: false, coverLinks: false, as: "div" },
  argTypes: {
    as: { control: "select", options: ["div", "li", "article", "section", "figure"] },
    label: { control: "text" },
    disabled: { control: "boolean" },
    coverLinks: { control: "boolean" },
    items: { control: false },
    children: { control: false },
    onOpenChange: { action: "openChange" },
  },
};

export default meta;
type Story = StoryObj<typeof ContextMenu>;

/** Right-click the note, or press and hold it on a touch screen. */
export const Default: Story = {
  args: { children: <Card><Text>The gate sticks after rain. Right-click or press and hold.</Text></Card> },
};

/** Built from what was pressed: the file adds "Download" and the words don't. */
export const FromWhatWasPressed: Story = {
  args: {
    items: (target) => [
      ...(target.closest("[data-file]") ? [{ key: "download", label: "Download", icon: <DownloadIcon /> }, "separator" as const] : []),
      ...ITEMS,
    ],
    children: (
      <Card>
        <Text>Here is the photo. Press the file, then these words.</Text>
        <Attachment data-file="gate.jpg" name="gate.jpg" detail="2.4 MB" />
      </Card>
    ),
  },
};

/** A row of small choices over the actions, for the few things done most. */
export const WithARow: Story = {
  args: {
    items: [
      { key: "react", label: "React", row: [
        { key: "up", label: "Thumbs up", icon: "👍", selected: true },
        { key: "heart", label: "Heart", icon: "❤️", selected: false },
        { key: "party", label: "Party", icon: "🎉", selected: false },
      ] },
      "separator",
      ...ITEMS,
    ],
    children: <Card><Text>I can bring the drill on Saturday.</Text></Card>,
  },
};

/** One menu over a whole list, whose rows are links. */
export const OverAList: Story = {
  args: {
    label: "Thread",
    coverLinks: true,
    items: (target) => (target.closest("[data-item]") ? ITEMS : []),
    children: (
      <NavList
        label="Threads"
        current="trip"
        items={[
          { id: "trip", label: "The trip", href: "#trip", description: "We leave at eight" },
          { id: "hut", label: "Hut booking", href: "#hut", description: "Booked until Sunday" },
        ]}
      />
    ),
  },
};
