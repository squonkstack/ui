import type React from "react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import type { IndicatorStyle } from "../../../theme/switches";
import { AiIcon, DocumentIcon, HomeIcon } from "../../functional-primitive/icon/icon";
import { Avatar } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import { NavList } from "./nav-list";

const ITEMS = [
  { id: "overview", label: "Overview", href: "#overview", icon: <HomeIcon /> },
  { id: "sightings", label: "Sightings", href: "#sightings", icon: <DocumentIcon />, end: "2" },
  { id: "payments", label: "Payments", href: "#payments" },
];

/** The test frame, on the theme's page colour. It takes the theme's variables itself, so a dark harness really is dark. */
function Frame({ children }: { children: React.ReactNode }) {
  const scope = useThemeCssVars();
  return (
    <div style={{ inlineSize: 240, padding: 8, background: "var(--squonk-roles-color-page)", ...scope.style }}>
      {scope.provide(children)}
    </div>
  );
}

/** A side navigation in one indicator style and colour mode. */
export function NavListHarness({
  mode = "light",
  indicatorStyle = "bar",
  onNavigate,
}: {
  mode?: "light" | "dark";
  indicatorStyle?: IndicatorStyle;
  onNavigate?: (id: string) => void;
}) {
  return (
    <SquonkThemeProvider mode={mode} primitives={{ indicatorStyle }}>
      <Frame>
        <NavList label="Main" items={ITEMS} current="overview" onNavigate={onNavigate} />
      </Frame>
    </SquonkThemeProvider>
  );
}

const TONED = [
  { id: "ann", label: "Ann", href: "#ann", tone: "violet", start: <Avatar name="Ann" icon={<AiIcon />} tone="violet" /> },
  { id: "coding", label: "Coding", href: "#coding", tone: "info", start: <Avatar name="Coding" icon={<AiIcon />} tone="info" />, status: "working" as const, statusLabel: "working" },
  {
    id: "kitchen", label: "Kitchen", href: "#kitchen", tone: "violet", start: <Avatar name="Kitchen" icon={<AiIcon />} tone="violet" />,
    status: "attention" as const, statusLabel: "needs your input on 1 thing",
    end: <Badge tone="warning" variant="count" aria-hidden="true">1</Badge>,
  },
  { id: "plain", label: "Plain", href: "#plain" },
];

/** Items that each have a colour and a picture; one is working and one waits for the person. */
export function TonedNavListHarness({ mode = "light", current = "ann" }: { mode?: "light" | "dark"; current?: string }) {
  return (
    <SquonkThemeProvider mode={mode} addedColorPrimitives={{ violet: { light: "#7c3aed", dark: "#a78bfa" } }}>
      <Frame>
        <NavList label="Chats" items={TONED} current={current} />
      </Frame>
    </SquonkThemeProvider>
  );
}
