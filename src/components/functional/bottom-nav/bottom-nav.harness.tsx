import type React from "react";
import { SquonkThemeProvider } from "../../../theme/theme-provider";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { CalendarIcon, DocumentIcon, HomeIcon, MenuIcon } from "../../functional-primitive/icon/icon";
import { Badge } from "../badge/badge";
import { BottomNav, type BottomNavItem } from "./bottom-nav";

/** The test frame, on the theme's page colour, a phone wide. */
function Frame({ children }: { children: React.ReactNode }) {
  const scope = useThemeCssVars();
  return (
    <div style={{ inlineSize: 360, blockSize: 200, overflowY: "auto", background: "var(--squonk-roles-color-page)", ...scope.style }} data-testid="scroller">
      <div style={{ blockSize: 600 }} />
      {scope.provide(children)}
    </div>
  );
}

/** Three pages and a More button, under a page that scrolls. */
export function BottomNavHarness({
  mode = "light",
  current = "overview",
  expanded = false,
  onNavigate,
  onMore = () => {},
}: {
  mode?: "light" | "dark";
  current?: string;
  expanded?: boolean;
  onNavigate?: (id: string) => void;
  onMore?: () => void;
}) {
  const items: BottomNavItem[] = [
    { id: "overview", label: "Overview", href: "#overview", icon: <HomeIcon /> },
    { id: "sightings", label: "Sightings", href: "#sightings", icon: <DocumentIcon />, badge: <Badge tone="error">2</Badge> },
    { id: "events", label: "Events and gatherings", href: "#events", icon: <CalendarIcon /> },
    { id: "more", label: "More", icon: <MenuIcon />, onPress: onMore, opens: "dialog", expanded },
  ];
  return (
    <SquonkThemeProvider mode={mode}>
      <Frame>
        <BottomNav label="Main" items={items} current={current} onNavigate={onNavigate} />
      </Frame>
    </SquonkThemeProvider>
  );
}
