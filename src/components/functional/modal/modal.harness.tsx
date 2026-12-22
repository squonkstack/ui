import React from "react";
import { Modal } from "./modal";
import { Button } from "../button/button";

export function NestedModalHarness() {
  const [outer, setOuter] = React.useState(false);
  const [inner, setInner] = React.useState(false);
  return <>
    <button onClick={() => setOuter(true)}>Open outer</button>
    <Modal open={outer} title="Outer" onClose={() => setOuter(false)}>
      <button onClick={() => setInner(true)}>Open inner</button>
    </Modal>
    <Modal open={inner} title="Inner" onClose={() => setInner(false)}>
      <button onClick={() => setOuter(false)}>Close outer first</button>
      <button onClick={() => setInner(false)}>Finish inner</button>
    </Modal>
  </>;
}

/** A dialog taller than the viewport, with a title row and footer actions. */
export function TallModalHarness() {
  return (
    <Modal
      open
      title="Choose a chat model"
      onClose={() => {}}
      footer={
        <>
          <Button variant="secondary">Cancel</Button>
          <Button variant="primary">Use this model</Button>
        </>
      }
    >
      {Array.from({ length: 30 }, (_, index) => (
        <p key={index}>Model option {index + 1}, with a sentence describing what it is good at.</p>
      ))}
    </Modal>
  );
}

/** A form that takes the whole of a phone's screen, with its action pinned. */
export function FillModalHarness() {
  return (
    <Modal open narrow="fill" size="xl" title="Project details" onClose={() => {}} footer={<Button variant="primary">Save</Button>}>
      {Array.from({ length: 40 }, (_, index) => <p key={index}>Detail {index + 1}</p>)}
    </Modal>
  );
}
