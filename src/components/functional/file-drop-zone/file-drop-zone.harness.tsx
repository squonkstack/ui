import React from "react";
import { FileDropZone, type FileDropZoneProps, type FileRejection } from "./file-drop-zone";

const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type, lastModified: 0 });

/** Files to start a story or test with, made in the browser. */
export const sampleFiles = {
  photo: () => file("squonk-at-dusk.jpg", "image/jpeg", 2_400_000),
  recording: () => file("crying-by-the-creek.m4a", "audio/mp4", 812_000),
  notes: () => file("field-notes.pdf", "application/pdf", 14_200),
};

type SampleName = keyof typeof sampleFiles;

/** A FileDropZone starting with sample files, named rather than passed, so tests can mount it. */
export function FileDropZoneWithSamples({ samples = [], ...props }: FileDropZoneProps & { samples?: SampleName[] }) {
  const [files] = React.useState(() => samples.map((name) => sampleFiles[name]()));
  return <FileDropZone {...props} defaultValue={files} />;
}

/** An uncontrolled FileDropZone that prints what it reported, for component tests. */
export function FileDropZoneHarness({ samples, ...props }: Omit<FileDropZoneProps, "onChange" | "onReject"> & { samples?: SampleName[] }) {
  const [files, setFiles] = React.useState<File[] | undefined>(undefined);
  const [rejected, setRejected] = React.useState<FileRejection[]>([]);
  return (
    <div style={{ width: 360 }}>
      <FileDropZoneWithSamples label="Evidence" {...props} samples={samples} onChange={setFiles} onReject={setRejected} />
      <output data-testid="files">{files ? files.map((f) => f.name).join(",") : ""}</output>
      <output data-testid="rejected">{rejected.map((r) => `${r.file.name}:${r.reason}`).join(",")}</output>
    </div>
  );
}
