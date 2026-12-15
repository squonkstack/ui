import type { Meta, StoryObj } from "@storybook/react";
import { Block } from "../../layout-primitive/block/block";
import { SquonkThemeProvider } from "@src/theme/theme-provider";
import { HStack } from "../../layout-primitive/hstack/hstack";
import { Presentation } from "../../style/presentation/presentation";
import { Calendar, DatePicker, DateRangePicker, RangeCalendar } from "./date-picker";
import { isWeekend } from "./date-picker.harness";

const meta: Meta<typeof DatePicker> = {
  title: "Components/Inputs/Date Picker",
  component: DatePicker,
  args: {
    label: "Walk date",
    helperText: "",
    error: "",
    locale: "en-NZ",
    fullWidth: false,
    disabled: false,
    readOnly: false,
    required: false,
  },
  argTypes: {
    label: { control: "text" },
    helperText: { control: "text" },
    error: { control: "text" },
    value: { control: "text" },
    defaultValue: { control: "text" },
    minValue: { control: "text" },
    maxValue: { control: "text" },
    locale: { control: "select", options: ["en-NZ", "en-US", "en-GB", "de-DE", "fr-FR", "ja-JP"] },
    firstDayOfWeek: { control: "select", options: [undefined, "sun", "mon", "sat"] },
    fullWidth: { control: "boolean" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
    required: { control: "boolean" },
    onChange: { action: "change" },
  },
};

export default meta;

type Story = StoryObj<typeof DatePicker>;

export const Default: Story = {};

export const WithValue: Story = {
  args: { defaultValue: "2026-12-13", helperText: "Walks leave at dusk from the creek car park." },
};

export const WithError: Story = {
  args: { label: "Date of the sighting", defaultValue: "2027-01-04", error: "Enter a date that isn't in the future" },
};

/** Only weekends from today on, up to three months ahead. */
export const Unavailable: Story = {
  args: {
    label: "Walk date",
    minValue: "2026-12-10",
    maxValue: "2027-03-10",
    isDateUnavailable: (iso: string) => !isWeekend(iso),
    helperText: "Walks run on Saturdays and Sundays.",
  },
};

/** The locale sets the order of the parts and the first day of the week. */
export const Locales: Story = {
  render: (args) => (
    <HStack gap="lg">
      <DatePicker {...args} label="en-NZ" locale="en-NZ" defaultValue="2026-12-13" />
      <DatePicker {...args} label="en-US" locale="en-US" defaultValue="2026-12-13" />
      <DatePicker {...args} label="de-DE" locale="de-DE" defaultValue="2026-12-13" />
      <DatePicker {...args} label="ja-JP" locale="ja-JP" defaultValue="2026-12-13" />
    </HStack>
  ),
};

export const Range: StoryObj<typeof DateRangePicker> = {
  render: () => (
    <DateRangePicker label="Stay at the field station" locale="en-NZ" defaultValue={{ start: "2026-12-18", end: "2026-12-22" }} helperText="Up to a week." />
  ),
};

export const InlineCalendar: StoryObj<typeof Calendar> = {
  render: () => <Calendar aria-label="Walk date" locale="en-NZ" defaultValue="2026-12-13" isDateUnavailable={(iso) => !isWeekend(iso)} />,
};

export const InlineRangeCalendar: StoryObj<typeof RangeCalendar> = {
  render: () => <RangeCalendar aria-label="Stay" locale="en-NZ" defaultValue={{ start: "2026-12-18", end: "2026-12-22" }} />,
};

export const Compact: Story = {
  render: (args) => (
    <Presentation register="compact">
      <DatePicker {...args} defaultValue="2026-12-13" />
    </Presentation>
  ),
};

export const Large: Story = {
  render: (args) => (
    <Presentation register="large">
      <DatePicker {...args} defaultValue="2026-12-13" />
    </Presentation>
  ),
};

export const Disabled: Story = {
  args: { label: "Joined", defaultValue: "2019-03-01", disabled: true },
};

export const ReadOnly: Story = {
  args: { label: "Renewal", defaultValue: "2027-03-01", readOnly: true },
};

export const Dark: Story = {
  render: (args) => (
    <HStack gap="lg" align="start">
      <DatePicker {...args} defaultValue="2026-12-13" helperText="Walks leave at dusk." />
      <Calendar aria-label="Walk date" locale="en-NZ" defaultValue="2026-12-13" />
    </HStack>
  ),
  decorators: [(Story) => <SquonkThemeProvider mode="dark"><Block background="surface" padding="lg"><Story /></Block></SquonkThemeProvider>],
};
