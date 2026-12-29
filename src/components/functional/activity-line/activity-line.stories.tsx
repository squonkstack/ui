import type { Meta, StoryObj } from "@storybook/react";
import { CheckIcon, SearchIcon, SendIcon } from "../../functional-primitive/icon/icon";
import { Text } from "../../functional-primitive/text/text";
import { Presentation } from "../../style/presentation/presentation";
import { Avatar } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import { Spinner } from "../spinner/spinner";
import { ActivityLine, ActivityList } from "./activity-line";

const meta: Meta<typeof ActivityLine> = {
  title: "Components/Conversation/Activity Line",
  component: ActivityLine,
  args: { label: "Searched the timetable", detail: "Wellington to Napier, Friday", guide: true, defaultOpen: false },
  argTypes: {
    label: { control: "text" },
    detail: { control: "text" },
    guide: { control: "boolean" },
    defaultOpen: { control: "boolean" },
    open: { control: false },
    start: { control: false },
    end: { control: false },
    children: { control: false },
    onSelect: { control: false },
    onOpenChange: { action: "openChange" },
  },
};

export default meta;
type Story = StoryObj<typeof ActivityLine>;

/** One line: what happened, more about it, and when. */
export const Default: Story = { args: { start: <SearchIcon />, end: "9:14 am" } };

/** With something inside, it opens to show it. */
export const Opens: Story = {
  args: { start: <SearchIcon />, end: "9:14 am", children: <Text>Two services: 8:15 am with a change in Palmerston North, and 1:40 pm direct.</Text> },
};

/** With `onSelect` it leads to where the work is. */
export const Leads: Story = {
  args: {
    start: <Presentation register="compact"><Avatar name="Timetable finder" shape="rounded" /></Presentation>,
    label: "Timetable finder", detail: "Find a train that gets in before 3 pm",
    end: <Badge tone="success" variant="dot">Done</Badge>, onSelect: () => {},
  },
};

/** A whole piece of work, with its steps inside. */
export const Steps: Story = {
  render: () => (
    <ActivityLine start={<Presentation register="compact"><Spinner label="Working" /></Presentation>} label="Planning the trip" end="12 s" defaultOpen>
      <ActivityList label="Steps">
        <ActivityLine start={<CheckIcon />} label="Read the calendar" detail="Friday 17 April" end="9:13 am" />
        <ActivityLine start={<SearchIcon />} label="Searched the timetable" detail="Wellington to Napier" end="9:14 am">
          <Text>Two services: 8:15 am with a change, and 1:40 pm direct.</Text>
        </ActivityLine>
        <ActivityLine start={<SendIcon />} label="Asked Priya which she prefers" end="9:14 am" />
      </ActivityList>
    </ActivityLine>
  ),
};
