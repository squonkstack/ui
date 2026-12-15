import type { Meta, StoryObj } from "@storybook/react";
import { Block } from "../../layout-primitive/block/block";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { VStack } from "../../layout-primitive/vstack/vstack";
import { HStack } from "../../layout-primitive/hstack/hstack";
import { Presentation } from "../../style/presentation/presentation";
import { Slider } from "./slider";

const meta: Meta<typeof Slider> = {
  title: "Components/Inputs/Slider",
  component: Slider,
  args: {
    label: "Call volume",
    helperText: "",
    error: "",
    minValue: 0,
    maxValue: 100,
    step: 1,
    defaultValue: 40,
    locale: "en-NZ",
    showValue: true,
    orientation: "horizontal",
    fullWidth: true,
    disabled: false,
  },
  argTypes: {
    label: { control: "text" },
    helperText: { control: "text" },
    error: { control: "text" },
    minValue: { control: "number" },
    maxValue: { control: "number" },
    step: { control: "number" },
    formatOptions: { control: "object" },
    locale: { control: "select", options: ["en-NZ", "en-US", "de-DE", "fr-FR", "ja-JP"] },
    showValue: { control: "boolean" },
    orientation: { control: "radio", options: ["horizontal", "vertical"] },
    fullWidth: { control: "boolean" },
    disabled: { control: "boolean" },
    onChange: { action: "change" },
    onChangeEnd: { action: "changeEnd" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 360 }}><Story /></div>],
};

export default meta;

type Story = StoryObj<typeof Slider>;

export const Default: Story = {};

export const WithHelperText: Story = {
  args: { label: "Confidence", defaultValue: 0.7, formatOptions: { style: "percent" }, minValue: 0, maxValue: 1, step: 0.05, helperText: "How sure are you it was a squonk?" },
};

/** Two thumbs: the value is `[start, end]`. */
export const Range: Story = {
  render: (args) => (
    <Slider
      {...args}
      label="Price range"
      defaultValue={[20, 80] as const}
      formatOptions={{ style: "currency", currency: "NZD", maximumFractionDigits: 0 }}
      thumbLabels={["Lowest price", "Highest price"]}
    />
  ),
};

/** The value is shown with `formatOptions`. */
export const Formats: Story = {
  render: (args) => (
    <VStack gap="lg">
      <Slider {...args} label="Confidence" formatOptions={{ style: "percent" }} minValue={0} maxValue={1} step={0.05} defaultValue={0.7} />
      <Slider {...args} label="Search radius" formatOptions={{ style: "unit", unit: "kilometer" }} minValue={1} maxValue={50} defaultValue={10} />
      <Slider {...args} label="Donation" formatOptions={{ style: "currency", currency: "NZD", maximumFractionDigits: 0 }} minValue={5} maxValue={200} step={5} defaultValue={25} />
    </VStack>
  ),
};

export const WithError: Story = {
  args: { label: "Party size", defaultValue: 12, minValue: 1, maxValue: 20, error: "Walks take up to 10 people" },
};

export const Vertical: Story = {
  render: (args) => (
    <HStack gap="xl">
      <div style={{ height: 200 }}><Slider {...args} label="Bass" orientation="vertical" defaultValue={30} /></div>
      <div style={{ height: 200 }}><Slider {...args} label="Treble" orientation="vertical" defaultValue={70} /></div>
    </HStack>
  ),
};

export const Compact: Story = {
  render: (args) => (
    <Presentation register="compact">
      <Slider {...args} />
    </Presentation>
  ),
};

export const Large: Story = {
  render: (args) => (
    <Presentation register="large">
      <Slider {...args} />
    </Presentation>
  ),
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Dark: Story = {
  render: (args) => (
    <VStack gap="lg">
      <Slider {...args} />
      <Slider {...args} label="Price range" defaultValue={[20, 80] as const} />
    </VStack>
  ),
  decorators: [(Story) => <SquonkThemeProvider mode="dark"><Block background="surface" padding="lg"><Story /></Block></SquonkThemeProvider>],
};
