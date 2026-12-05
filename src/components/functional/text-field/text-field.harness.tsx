import React from "react";
import { TextField } from "./text-field";

// Playwright component tests mount only components from their own files.

const SERVERS = [
  { value: "https://api.openai.com/v1", label: "OpenAI" },
  { value: "http://localhost:11434/v1", label: "Ollama", description: "On this computer" },
];

/** A controlled TextField with server addresses as suggestions. */
export function SuggestedAddress({ onValue }: { onValue?: (value: string) => void }) {
  const [value, setValue] = React.useState("");
  return (
    <TextField
      label="Address"
      suggestions={SERVERS}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        onValue?.(event.target.value);
      }}
    />
  );
}
