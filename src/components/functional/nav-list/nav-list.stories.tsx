import type React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { INDICATOR_STYLE_NAMES, INDICATOR_STYLES } from "../../../theme/switches";
import {
  CalendarIcon,
  DocumentIcon,
  FolderIcon,
  HomeIcon,
  MailIcon,
  PaymentIcon,
  SettingsIcon,
} from "../../functional-primitive/icon/icon";
import { Avatar } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import { Presentation } from "../../style/presentation/presentation";
import { AiIcon } from "../../functional-primitive/icon/icon";
import { Text } from "../../functional-primitive/text/text";
import { DropdownMenu } from "../dropdown-menu/dropdown-menu";
import { TextField } from "../text-field/text-field";
import { NavList, type NavListItem } from "./nav-list";
import styles from "./nav-list-stories.module.css";

const ITEMS: NavListItem[] = [
  { id: "overview", label: "Overview", href: "#overview", icon: <HomeIcon /> },
  { id: "membership", label: "Membership", href: "#membership", icon: <FolderIcon /> },
  { id: "sightings", label: "Sightings", href: "#sightings", icon: <DocumentIcon />, end: <Badge tone="warning">1 due</Badge> },
  { id: "payments", label: "Payments", href: "#payments", icon: <PaymentIcon /> },
  { id: "plans", label: "Instalment plans", href: "#plans", icon: <CalendarIcon /> },
  { id: "newsletters", label: "Newsletters", href: "#newsletters", icon: <MailIcon />, end: "3" },
  { id: "settings", label: "Settings", href: "#settings", icon: <SettingsIcon /> },
];

const PLAIN = ITEMS.map(({ id, label, href }) => ({ id, label, href }));

const meta = {
  title: "Components/Navigation/NavList",
  component: NavList,
  args: { label: "Main", items: PLAIN, current: "overview", orientation: "vertical" },
  argTypes: {
    current: { control: "select", options: PLAIN.map((item) => item.id) },
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
  },
} satisfies Meta<typeof NavList>;

/** A side navigation's width. */
const sideFrame = [(Story: React.ComponentType) => <div className={styles.frame}><Story /></div>];

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { decorators: sideFrame };

/** Icons before the labels and counts or badges after them. */
export const WithIconsAndCounts: Story = { args: { items: ITEMS, current: "sightings" }, decorators: sideFrame };

/** A row across the top of a section. */
export const Horizontal: Story = {
  args: { orientation: "horizontal", items: PLAIN.slice(0, 4), current: "membership" },
  decorators: [(Story) => <div className={styles.wide}><Story /></div>],
};

/** Pages that exist but can't be opened yet show dimmed, with a tooltip that says why. */
export const DisabledItems: Story = {
  args: {
    orientation: "horizontal",
    current: "overview",
    items: [
      PLAIN[0],
      { ...PLAIN[1], disabled: true, title: "Coming later" },
      { ...PLAIN[2], disabled: true, title: "Coming later" },
    ],
  },
  decorators: [(Story) => <div className={styles.wide}><Story /></div>],
};

const face = (name: string, tone: string) => (
  <Presentation register="compact">
    <Avatar name={name} icon={<AiIcon />} tone={tone} shape="rounded" />
  </Presentation>
);

const ASSISTANTS: NavListItem[] = [
  { id: "ann", label: "Ann's assistant", href: "#ann", tone: "violet", start: face("Ann's assistant", "violet") },
  { id: "coding", label: "Coding", href: "#coding", tone: "info", start: face("Coding", "info"), status: "working", statusLabel: "working" },
  { id: "house", label: "House maintenance", href: "#house", tone: "success", start: face("House maintenance", "success") },
  {
    id: "kitchen", label: "Kitchen", href: "#kitchen", tone: "orange", start: face("Kitchen", "orange"),
    status: "attention", statusLabel: "needs your input on 1 thing",
    end: <Badge tone="warning" variant="count" aria-hidden="true">1</Badge>,
  },
];

/**
 * Items that each have a colour and a picture, such as one per assistant. A
 * light travels round the one that is working; the one that waits for the
 * person has a still edge and a count. Neither is written on the row:
 * `statusLabel` says it to assistive technology.
 */
export const TonedItemsWithStatus: Story = {
  decorators: sideFrame,
  render: (args) => (
    <SquonkThemeProvider addedColorPrimitives={{ violet: { light: "#7c3aed", dark: "#a78bfa" }, orange: { light: "#c2410c", dark: "#fb923c" } }}>
      <NavList {...args} label="Chats" items={ASSISTANTS} current="ann" />
    </SquonkThemeProvider>
  ),
};

const more = (name: string) => (
  <DropdownMenu
    triggerVariant="icon"
    triggerLabel={`More for ${name}`}
    align="end"
    items={[{ key: "rename", label: "Rename" }, { key: "archive", label: "Archive" }]}
  />
);

/**
 * A list of conversations: a quieter line under each label, and a menu at the
 * end of the row that takes the time's place when you point at it. Inside a
 * compact `Presentation` the rows are closer together.
 */
export const DescriptionsAndActions: Story = {
  decorators: sideFrame,
  render: (args) => (
    <Presentation register="compact">
      <NavList
        {...args}
        label="Conversations"
        current="trip"
        items={[
          { id: "trip", label: "The trip to Napier", href: "#trip", description: "We leave at eight", end: "2m", action: more("The trip to Napier") },
          { id: "hut", label: "Hut booking", href: "#hut", description: "It's ours from Friday, and the key is behind the door", end: "1h", action: more("Hut booking") },
          { id: "firewood", label: "Firewood", href: "#firewood", end: "3d", action: more("Firewood") },
        ]}
      />
    </Presentation>
  ),
};

/** An item's `editor` takes the row's place while it's being changed, here to rename it. */
export const RenamingInPlace: Story = {
  decorators: sideFrame,
  render: (args) => (
    <Presentation register="compact">
      <NavList
        {...args}
        label="Conversations"
        current="trip"
        items={[
          { id: "trip", label: "The trip to Napier", href: "#trip", end: "2m" },
          { id: "hut", label: "Hut booking", href: "#hut", editor: <TextField aria-label="Name" defaultValue="Hut booking" /> },
          { id: "firewood", label: "Firewood", href: "#firewood", end: "3d" },
        ]}
      />
    </Presentation>
  ),
};

/**
 * The theme's `indicatorStyle` in each of its settings: how the current page
 * is marked, and (point at the items) how hovering is.
 */
export const IndicatorStyles: Story = {
  decorators: [(Story) => <div className={styles.wide}><Story /></div>],
  render: (args) => (
    <div className={styles.styles}>
      {INDICATOR_STYLE_NAMES.map((style) => (
        <div key={style} className={styles.style}>
          <Text weight="bold">{style}</Text>
          <Text tone="secondary">{INDICATOR_STYLES[style].what}</Text>
          <SquonkThemeProvider primitives={{ indicatorStyle: style }}>
            <NavList {...args} label={`Main, ${style}`} items={PLAIN.slice(0, 4)} current="overview" />
          </SquonkThemeProvider>
        </div>
      ))}
    </div>
  ),
};

/**
 * Any effect is a few token values. Here, a pill-cornered border with a
 * gap around the current page, and the same, thinner and quieter, under the
 * pointer.
 */
export const BorderWithAGap: Story = {
  decorators: sideFrame,
  render: (args) => (
    <SquonkThemeProvider
      primitives={{ indicatorStyle: "ring" }}
      roleBindings={{
        "roles.indicator.radius": "borders.radius.full",
        "roles.indicator.current.gap": "3px",
        "roles.indicator.hover.color": "roles.color.edge",
      }}
    >
      <NavList {...args} items={ITEMS} />
    </SquonkThemeProvider>
  ),
};
