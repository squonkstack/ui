import { describe, expect, it } from "vitest";
import { fileMatchesAccept, formatFileSize, sortIncomingFiles } from "./file-drop-zone-rules";

const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type });

describe("fileMatchesAccept", () => {
  it("accepts everything without a list", () => {
    expect(fileMatchesAccept(file("a.exe", "application/x-msdownload"))).toBe(true);
    expect(fileMatchesAccept(file("a.exe", "application/x-msdownload"), [])).toBe(true);
  });

  it("matches extensions, exact types and wildcards, ignoring case", () => {
    expect(fileMatchesAccept(file("Report.PDF", ""), [".pdf"])).toBe(true);
    expect(fileMatchesAccept(file("photo.jpg", "image/jpeg"), ["image/*"])).toBe(true);
    expect(fileMatchesAccept(file("call.mp3", "audio/mpeg"), ["image/*", "audio/mpeg"])).toBe(true);
    expect(fileMatchesAccept(file("notes.txt", "text/plain"), ["image/*", ".pdf"])).toBe(false);
  });
});

describe("sortIncomingFiles", () => {
  it("rejects the wrong type and oversized files", () => {
    const big = file("big.png", "image/png", 2000);
    const txt = file("a.txt", "text/plain");
    const ok = file("ok.png", "image/png");
    const result = sortIncomingFiles([big, txt, ok], [], { accept: ["image/*"], maxSize: 1000, multiple: true });
    expect(result.files).toEqual([ok]);
    expect(result.rejected).toEqual([{ file: big, reason: "size" }, { file: txt, reason: "type" }]);
  });

  it("adds to the held files up to maxFiles", () => {
    const held = [file("1.png", "image/png")];
    const [a, b] = [file("2.png", "image/png"), file("3.png", "image/png")];
    const result = sortIncomingFiles([a, b], held, { maxFiles: 2, multiple: true });
    expect(result.files).toEqual([held[0], a]);
    expect(result.rejected).toEqual([{ file: b, reason: "count" }]);
  });

  it("replaces the held file when only one is allowed", () => {
    const held = [file("old.png", "image/png")];
    const [a, b] = [file("new.png", "image/png"), file("extra.png", "image/png")];
    const result = sortIncomingFiles([a, b], held, { multiple: false });
    expect(result.files).toEqual([a]);
    expect(result.rejected).toEqual([{ file: b, reason: "count" }]);
  });

  it("keeps the held file when nothing new fits", () => {
    const held = [file("old.png", "image/png")];
    const result = sortIncomingFiles([file("a.txt", "text/plain")], held, { accept: ["image/*"] });
    expect(result.files).toEqual(held);
  });
});

describe("formatFileSize", () => {
  it("steps up by thousands", () => {
    expect(formatFileSize(820, "en-NZ")).toBe("820 byte");
    expect(formatFileSize(14_200, "en-NZ")).toBe("14 kB");
    expect(formatFileSize(2_400_000, "en-NZ")).toBe("2.4 MB");
    expect(formatFileSize(1_500_000_000, "en-NZ")).toBe("1.5 GB");
  });
});
