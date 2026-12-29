import React from "react";
import { Button } from "../button/button";
import { Popover } from "./popover";

/** A popover with no trigger, opened from a button elsewhere beside its subject. */
export function AnchoredPopoverHarness() {
  const [beside, setBeside] = React.useState<Element | null>(null);
  const subject = React.useRef<HTMLParagraphElement>(null);
  return (
    <div style={{ padding: 16 }}>
      <p ref={subject} data-testid="subject" style={{ margin: "0 0 160px" }}>The heron by the east dyke</p>
      <Button onClick={() => setBeside(subject.current)}>Open the note</Button>
      <Popover label="Add a note" anchor={beside} open={beside !== null} onOpenChange={(open) => { if (!open) setBeside(null); }}>
        <a href="#note">Write one</a>
      </Popover>
    </div>
  );
}
