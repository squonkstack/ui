import type { Meta, StoryObj } from "@storybook/react";
import { Prose } from "./prose";

const WRITING = (
  <>
    <h1>A weekend at the hut</h1>
    <p>We left on Friday after work and walked in by torchlight. The track is <strong>well marked</strong> but <em>steep</em> at the end, and <a href="#map">the map</a> shows where the bridge is out.</p>
    <h2>What to bring</h2>
    <ul>
      <li>Firewood, as there is none left in the shed</li>
      <li>The blue key
        <ul><li>It hangs behind the door</li></ul>
      </li>
    </ul>
    <h3>Getting the stove going</h3>
    <ol>
      <li>Open the damper</li>
      <li>Set the dial to <code>low</code></li>
    </ol>
    <blockquote><p>Leave it as you would like to find it.</p></blockquote>
    <table>
      <thead><tr><th>Day</th><th>Weather</th><th>Walk</th></tr></thead>
      <tbody><tr><td>Saturday</td><td>Fine</td><td>To the lake, 4 hours</td></tr><tr><td>Sunday</td><td>Rain from noon</td><td>Home, 2 hours</td></tr></tbody>
    </table>
    <pre><code>{"hut --open --stove low"}</code></pre>
    <hr />
    <p>Booked until the end of April.</p>
  </>
);

const meta: Meta<typeof Prose> = {
  title: "Components/Text and icons/Prose",
  component: Prose,
  args: { density: "article", children: WRITING },
  argTypes: {
    density: { control: "radio", options: ["article", "message"] },
    children: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Prose>;

/** A page of reading. */
export const Article: Story = {};

/** Writing inside something else, such as a chat message or a comment. */
export const InAMessage: Story = { args: { density: "message" } };
