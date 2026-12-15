/**
 * A menu button in the top-right corner of the docs site on phones.
 *
 * Below Storybook's 600px breakpoint the sidebar is replaced by a bottom bar
 * whose only way into the navigation is a small icon beside the page name,
 * which readers miss. This adds the familiar hamburger button where people
 * look for one, and opens Storybook's own mobile navigation drawer through
 * its API, so the bottom bar keeps working as it did.
 */
import type { API } from "storybook/manager-api";

/** Storybook's own mobile breakpoint, as in theme-dock.tsx. */
const MOBILE_QUERY = "(max-width: 599.98px)";

/** The preview toolbar Storybook shows along the top of a story. */
const TOOLBAR = '[data-testid="sb-preview-toolbar"]';
/** Storybook's mobile navigation drawer. */
const MENU = "#storybook-mobile-menu";
/** The toolbar's height in Storybook 10. */
const TOOLBAR_HEIGHT = "40px";

const MENU_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;

const CSS = `
  .squonk-mobile-menu-button {
    display: none;
  }
  @media ${MOBILE_QUERY} {
    .squonk-mobile-menu-button {
      position: fixed;
      top: max(12px, env(safe-area-inset-top));
      right: max(12px, env(safe-area-inset-right));
      z-index: 10;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 1px solid var(--sb-border-strong);
      border-radius: 12px;
      background: color-mix(in srgb, var(--sb-bg) 86%, transparent);
      -webkit-backdrop-filter: saturate(1.4) blur(12px);
      backdrop-filter: saturate(1.4) blur(12px);
      box-shadow: 0 4px 14px -6px rgb(0 0 0 / 0.35);
      color: var(--sb-fg);
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: color 160ms ease, border-color 160ms ease;
    }
    .squonk-mobile-menu-button:hover,
    .squonk-mobile-menu-button:active {
      color: var(--sb-accent);
      border-color: var(--sb-accent);
    }
    .squonk-mobile-menu-button:focus-visible {
      outline: 2px solid var(--sb-accent);
      outline-offset: 2px;
    }
    /* Stories have a toolbar along the top: the button takes the end of it,
       and the toolbar's tools scroll in the space left of the button. */
    .squonk-mobile-menu-button[data-on-toolbar] {
      top: 0;
      right: 0;
      width: ${TOOLBAR_HEIGHT};
      height: ${TOOLBAR_HEIGHT};
      border-width: 0 0 1px 1px;
      border-color: var(--sb-border);
      border-radius: 0;
      background: var(--sb-bg);
      box-shadow: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .squonk-mobile-menu-button[data-on-toolbar]:focus-visible {
      outline-offset: -2px;
    }
    ${TOOLBAR} {
      box-sizing: border-box;
      padding-right: ${TOOLBAR_HEIGHT};
    }

    /* Storybook's navigation drawer. It is a bottom sheet 80% of the screen
       tall over a dimmed page, which on a phone leaves a dark band above the
       menu, and larger at Android's text scaling, which narrows the page. The
       menu fills the screen instead, like a phone app's. */
    ${MENU} {
      top: 0 !important;
      height: 100dvh !important;
      max-height: none !important;
      border-radius: 0 !important;
      background: var(--sb-bg) !important;
      overscroll-behavior: contain;
    }
    /* The desktop sidebar's minimum width and divider don't apply here: at
       large text sizes the minimum is wider than the screen, which pushed the
       search box off the edge and added a sideways scroll bar. */
    ${MENU} .sidebar-container {
      min-width: 0 !important;
      max-width: 100%;
      border-right: 0;
      background: var(--sb-bg);
    }
    ${MENU} .sidebar-container > * {
      min-width: 0;
      max-width: 100%;
    }
    /* Storybook focuses its skip link when the drawer opens, so it shows as a
       large pill. Skipping to the page from inside a modal menu does nothing
       useful: the close button and links are right there. */
    ${MENU} a[href="#storybook-preview-wrapper"] {
      display: none;
    }
    /* The header is opaque and in the menu's colour here, and starts at the
       very top: the frosted strip let the page's glow show through, and the
       list's top padding left a band above it. */
    ${MENU} #storybook-sidebar-region .sidebar-header {
      margin-top: -16px;
      padding-top: max(14px, env(safe-area-inset-top));
      background: var(--sb-bg);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;

/**
 * Adds the button and its styles to the manager document. Returns a function
 * that removes them again.
 */
export function mountMobileMenuButton(
  api: API,
  doc: Document = document
): () => void {
  const style = doc.createElement("style");
  style.textContent = CSS;
  doc.head.appendChild(style);

  const button = doc.createElement("button");
  button.type = "button";
  button.className = "squonk-mobile-menu-button";
  button.setAttribute("aria-label", "Open menu");
  button.setAttribute("aria-haspopup", "dialog");
  button.title = "Menu";
  button.innerHTML = MENU_ICON;
  button.addEventListener("click", () => api.setMobileNavigation(true));
  doc.body.appendChild(button);

  // Storybook keeps the toolbar in the page on docs pages but hides it, so
  // whether it shows is read from its size, after every change to the layout.
  const placeButton = () => {
    const toolbar = doc.querySelector<HTMLElement>(TOOLBAR);
    button.toggleAttribute("data-on-toolbar", (toolbar?.offsetHeight ?? 0) > 0);
  };
  placeButton();
  const observer = new MutationObserver(placeButton);
  observer.observe(doc.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style"],
  });

  return () => {
    observer.disconnect();
    button.remove();
    style.remove();
  };
}
