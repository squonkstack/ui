import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { INDICATOR_STYLE_NAMES } from "../../../theme/switches";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { Text } from "../../functional-primitive/text/text";
import {
  CalendarIcon,
  DocumentIcon,
  HomeIcon,
  MenuIcon,
  PaymentIcon,
} from "../../functional-primitive/icon/icon";
import { Badge } from "../badge/badge";
import { Drawer } from "../drawer/drawer";
import { NavList } from "../nav-list/nav-list";
import { BottomNav, type BottomNavItem } from "./bottom-nav";
import styles from "./bottom-nav-stories.module.css";

const ITEMS: BottomNavItem[] = [
  { id: "overview", label: "Overview", href: "#overview", icon: <HomeIcon /> },
  { id: "sightings", label: "Sightings", href: "#sightings", icon: <DocumentIcon /> },
  { id: "events", label: "Events", href: "#events", icon: <CalendarIcon /> },
  { id: "payments", label: "Payments", href: "#payments", icon: <PaymentIcon /> },
];

/** A phone's width, with the page above the bar. */
const phone = [
  (Story: React.ComponentType) => (
    <div className={styles.phone}>
      <div className={styles.page}><Text tone="secondary">The page scrolls above the bar.</Text></div>
      <Story />
    </div>
  ),
];

const meta = {
  title: "Components/Navigation/BottomNav",
  component: BottomNav,
  args: { label: "Main", items: ITEMS, current: "overview", position: "sticky" },
  argTypes: {
    current: { control: "select", options: ITEMS.map((item) => item.id) },
    position: { control: "inline-radio", options: ["sticky", "static"] },
  },
  decorators: phone,
} satisfies Meta<typeof BottomNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A count on the corner of an icon. Screen readers read it after the label. */
export const WithABadge: Story = {
  args: {
    items: ITEMS.map((item) => (item.id === "payments" ? { ...item, badge: <Badge tone="error">2</Badge> } : item)),
  },
};

function MoreExample() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <BottomNav
        label="Main"
        current="overview"
        items={[
          ...ITEMS.slice(0, 3),
          { id: "more", label: "More", icon: <MenuIcon />, onPress: () => setOpen(true), opens: "dialog", expanded: open },
        ]}
      />
      <Drawer open={open} onClose={() => setOpen(false)} placement="bottom" title="More">
        <NavList
          label="More pages"
          onNavigate={() => setOpen(false)}
          items={[
            { id: "payments", label: "Payments", href: "#payments", icon: <PaymentIcon /> },
            { id: "newsletters", label: "Newsletters", href: "#newsletters" },
            { id: "settings", label: "Settings", href: "#settings" },
          ]}
        />
      </Drawer>
    </>
  );
}

/** More than five pages: the busiest four stay in the bar, and More opens the rest in a sheet. */
export const MorePagesInASheet: Story = { render: () => <MoreExample /> };

/** The mark behind the current page's icon follows the theme's `indicatorStyle`, as `NavList`'s does. */
export const IndicatorStyles: Story = {
  decorators: [(Story) => <div className={styles.styles}><Story /></div>],
  render: (args) => (
    <>
      {INDICATOR_STYLE_NAMES.map((style) => (
        <div key={style}>
          <Text weight="bold">{style}</Text>
          <SquonkThemeProvider primitives={{ indicatorStyle: style }}>
            <BottomNav {...args} label={`Main, ${style}`} position="static" />
          </SquonkThemeProvider>
        </div>
      ))}
    </>
  ),
};
