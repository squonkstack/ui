import type { Meta, StoryObj } from "@storybook/react";
import { Block } from "../../layout-primitive/block/block";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { VStack } from "../../layout-primitive/vstack/vstack";
import { Presentation } from "../../style/presentation/presentation";
import { NumberField } from "./number-field";

const meta: Meta<typeof NumberField> = {
  title: "Components/Inputs/Number Field",
  component: NumberField,
  args: {
    label: "Binoculars",
    helperText: "",
    error: "",
    locale: "en-NZ",
    hideStepper: false,
    fullWidth: true,
    disabled: false,
    readOnly: false,
    required: false,
  },
  argTypes: {
    label: { control: "text" },
    helperText: { control: "text" },
    error: { control: "text" },
    locale: { control: "select", options: ["en-NZ", "en-US", "en-GB", "de-DE", "fr-FR", "ja-JP"] },
    minValue: { control: "number" },
    maxValue: { control: "number" },
    step: { control: "number" },
    formatOptions: { control: "object" },
    hideStepper: { control: "boolean" },
    fullWidth: { control: "boolean" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    required: { control: "boolean" },
    onChange: { action: "change" },
    ref: {
      description: "Ref to the input",
      control: false,
      table: { type: { summary: "React.Ref<HTMLInputElement>" } },
    },
  },
};

export default meta;

type Story = StoryObj<typeof NumberField>;

export const Default: Story = {};

export const WithValue: Story = {
  args: { label: "Squonks seen", defaultValue: 3, minValue: 0, helperText: "Count each squonk once, even if it came back." },
};

export const WithError: Story = {
  args: { label: "Party size", defaultValue: 0, minValue: 0, error: "At least one person must go on the walk" },
};

/** Percentages, units and fixed decimals come from `formatOptions`. */
export const Formats: Story = {
  render: (args) => (
    <VStack gap="md">
      <NumberField {...args} label="Canopy cover" formatOptions={{ style: "percent" }} step={0.05} minValue={0} maxValue={1} defaultValue={0.35} />
      <NumberField {...args} label="Distance walked" formatOptions={{ style: "unit", unit: "kilometer", maximumFractionDigits: 1 }} step={0.5} minValue={0} defaultValue={4.5} />
      <NumberField {...args} label="Temperature" formatOptions={{ style: "unit", unit: "celsius", signDisplay: "exceptZero" }} defaultValue={-2} />
      <NumberField {...args} label="Elevation" formatOptions={{ style: "unit", unit: "meter", maximumFractionDigits: 0 }} step={10} defaultValue={1240} />
    </VStack>
  ),
};

/** The locale sets the decimal point and the grouping. */
export const Locales: Story = {
  render: (args) => (
    <VStack gap="md">
      <NumberField {...args} label="en-NZ" locale="en-NZ" formatOptions={{ maximumFractionDigits: 2 }} defaultValue={12345.67} />
      <NumberField {...args} label="de-DE" locale="de-DE" formatOptions={{ maximumFractionDigits: 2 }} defaultValue={12345.67} />
      <NumberField {...args} label="fr-FR" locale="fr-FR" formatOptions={{ maximumFractionDigits: 2 }} defaultValue={12345.67} />
    </VStack>
  ),
};

export const MinAndMax: Story = {
  args: { label: "Tickets", minValue: 1, maxValue: 6, defaultValue: 6, helperText: "Up to six per member." },
};

/** For numbers people type rather than nudge, such as a year. */
export const WithoutStepper: Story = {
  args: { label: "Year you joined", hideStepper: true, formatOptions: { useGrouping: false }, minValue: 1900, maxValue: 2026, placeholder: "2019" },
};

export const Compact: Story = {
  render: (args) => (
    <Presentation register="compact">
      <NumberField {...args} defaultValue={2} />
    </Presentation>
  ),
};

export const Large: Story = {
  render: (args) => (
    <Presentation register="large">
      <NumberField {...args} defaultValue={2} />
    </Presentation>
  ),
};

export const Disabled: Story = {
  args: { defaultValue: 2, disabled: true },
};

export const ReadOnly: Story = {
  args: { defaultValue: 2, readOnly: true },
};

export const Dark: Story = {
  args: { label: "Squonks seen", defaultValue: 3, minValue: 0, helperText: "Count each squonk once, even if it came back." },
  decorators: [(Story) => <SquonkThemeProvider mode="dark"><Block background="surface" padding="lg"><Story /></Block></SquonkThemeProvider>],
};
