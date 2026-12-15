import type { Meta, StoryObj } from "@storybook/react";
import { Block } from "../../layout-primitive/block/block";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { Presentation } from "../../style/presentation/presentation";
import { FileDropZone } from "./file-drop-zone";
import { sampleFiles } from "./file-drop-zone.harness";

const meta: Meta<typeof FileDropZone> = {
  title: "Components/Inputs/File Drop Zone",
  component: FileDropZone,
  args: {
    label: "Evidence",
    helperText: "A photo or sound recording, up to 10 MB.",
    error: "",
    accept: ["image/*", "audio/*"],
    multiple: false,
    maxSize: 10_000_000,
    fullWidth: true,
    disabled: false,
  },
  argTypes: {
    label: { control: "text" },
    helperText: { control: "text" },
    error: { control: "text" },
    accept: { control: "object" },
    multiple: { control: "boolean" },
    maxFiles: { control: "number" },
    maxSize: { control: "number" },
    dropText: { control: "text" },
    buttonText: { control: "text" },
    camera: { control: "radio", options: [undefined, "environment", "user"] },
    fullWidth: { control: "boolean" },
    disabled: { control: "boolean" },
    onChange: { action: "change" },
    onReject: { action: "reject" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 420 }}><Story /></div>],
};

export default meta;

type Story = StoryObj<typeof FileDropZone>;

export const Default: Story = {};

export const WithFile: Story = {
  args: { defaultValue: [sampleFiles.photo()] },
};

/** `multiple` holds several files, up to `maxFiles`. */
export const Multiple: Story = {
  args: {
    label: "Attachments",
    helperText: "Up to 5 files: photos, recordings or PDFs, 10 MB each.",
    accept: ["image/*", "audio/*", ".pdf"],
    multiple: true,
    maxFiles: 5,
    defaultValue: [sampleFiles.photo(), sampleFiles.recording(), sampleFiles.notes()],
  },
};

export const WithError: Story = {
  args: { error: "Add a photo or recording of the sighting" },
};

/** On phones, `camera` offers to take a photo there and then. */
export const Camera: Story = {
  args: { label: "Photo of the tracks", accept: ["image/*"], camera: "environment", helperText: "Take one now or choose one you have." },
};

export const Compact: Story = {
  render: (args) => (
    <Presentation register="compact">
      <FileDropZone {...args} />
    </Presentation>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: [sampleFiles.photo()] },
};

export const Dark: Story = {
  args: { multiple: true, defaultValue: [sampleFiles.photo(), sampleFiles.notes()], accept: ["image/*", ".pdf"] },
  decorators: [(Story) => <SquonkThemeProvider mode="dark"><Block background="surface" padding="lg"><Story /></Block></SquonkThemeProvider>],
};
