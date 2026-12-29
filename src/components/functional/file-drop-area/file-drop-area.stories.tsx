import type { Meta, StoryObj } from "@storybook/react";
import { Text } from "../../functional-primitive/text/text";
import { Card } from "../../layout/card/card";
import { FileDropArea } from "./file-drop-area";

const meta: Meta<typeof FileDropArea> = {
  title: "Components/Inputs/File Drop Area",
  component: FileDropArea,
  args: { label: "Drop to attach", disabled: false },
  argTypes: {
    label: { control: "text" },
    disabled: { control: "boolean" },
    children: { control: false },
    onFiles: { action: "files" },
  },
};

export default meta;
type Story = StoryObj<typeof FileDropArea>;

/** Drag a file from your computer over the notes. */
export const Default: Story = {
  args: {
    children: (
      <Card>
        <Text weight="bold">Trip notes</Text>
        <Text>We leave at eight. Drag a photo or a ticket anywhere over these notes to add it.</Text>
        <Text>Priya has the keys to the hut.</Text>
      </Card>
    ),
  },
};
