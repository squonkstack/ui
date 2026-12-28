"use client";

import { clsx } from "clsx";
import React, { useMemo } from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { SemanticSurface } from "../../../theme/semantic-surface";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { PolymorphicComponentProps } from "../../../types/polymorphic-types";
import { cardBackground, cardToneProps, type CardTone, type CardVariant } from "../card/card";
import cardStyles from "../card/card.module.css";
import { usePresentation } from "../../style/presentation/presentation";
import styles from "./interactive-card.module.css";
import type { SquonkTheme } from "../../../theme/theme-context";
import { Motion } from "../../animation/motion/motion";

export type InteractiveCardProps<E extends React.ElementType = "section"> =
  PolymorphicComponentProps<
    E,
    {
      /** Same variants as `Card`. */
      variant?: CardVariant;
      /** Same as `Card`: washes the card in a tone's colour, a built-in
       *  tone or the key of a colour the theme added. */
      tone?: CardTone | (string & {});
      /** Same as `Card`: a still, heavier edge in the attention colour,
       *  for a card that waits for the person. Keyboard focus draws its
       *  own ring in its place while the card has focus. */
      attention?: boolean;
      /** Card content. For a card that also holds its own links or buttons, leave out `onClick` and put a `CardAction` in its heading. */
      children?: React.ReactNode;
    }
  >;

/**
 * `InteractiveCard` is `Card` plus a hover-lift state — the visual cue that
 * "this card responds to interaction". Use it for a card that links
 * somewhere (combine with `as="a" href="…"`) or that opens a detail panel
 * on click. For a static information card, use `Card`.
 *
 * A card that also holds its own buttons or links takes a `CardAction` for
 * its main action, in place of `as` or `onClick`: screen readers then meet
 * separate controls, not a button full of buttons.
 *
 * Like `Card`, it exposes only the `variant` intent prop — layout is
 * delegated to a `VStack` / `HStack` / `Grid` / `Block` inside, padding adapts to the
 * ambient `Presentation` register.
 */
export function InteractiveCard<E extends React.ElementType = "section">({
  as,
  children,
  variant = "outlined",
  tone,
  attention = false,
  onClick,
  onKeyDown,
  onKeyUp,
  role,
  tabIndex,
  className,
  style,
  ...otherProps
}: InteractiveCardProps<E>) {
  const Component = as || "section";
  const register = usePresentation();
  const nativeAction = Component === "a" || Component === "button";
  const emulateButton = !nativeAction && typeof Component === "string" && Boolean(onClick);
  const nestedControl = (event: React.SyntheticEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return false;
    const control = target.closest('a[href], button, input, select, textarea, summary, [role="button"], [role="link"], [contenteditable="true"], [tabindex]');
    return control !== null && control !== event.currentTarget && event.currentTarget.contains(control);
  };
  const background = useMemo(() => (theme: SquonkTheme) => cardBackground(theme, variant, tone), [variant, tone]);
  const themeVars = useThemeCssVars();
  const toned = cardToneProps(tone);
  const shared = {
    className: clsx(cardStyles.root, styles.root, className),
    style: { ...themeVars.style, "--card-padding": `var(--squonk-presentation-card-padding-${register})`, ...toned.style, ...style },
    "data-variant": variant,
    "data-tone": toned["data-tone"],
    "data-attention": attention || undefined,
  };
  const content = themeVars.provide(<SemanticSurface background={background}>{children}</SemanticSurface>);

  // A link or button card is React Aria's Link or Button, for its press,
  // hover and focus-visible handling.
  if (Component === "a" || Component === "button") {
    const AriaComponent: React.ElementType = Component === "a" ? AriaLink : AriaButton;
    return (
      <Motion.Feedback>
        <AriaComponent {...shared} {...otherProps} onClick={onClick} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
          {content}
        </AriaComponent>
      </Motion.Feedback>
    );
  }

  // Any other element emulates a button by hand, because it may hold its
  // own controls, which a real (or React Aria) button cannot contain.
  return (
    <Motion.Feedback>
      <Component
        {...shared}
        {...otherProps}
        role={role ?? (emulateButton ? "button" : undefined)}
        tabIndex={tabIndex ?? (emulateButton ? 0 : undefined)}
        onClick={(event: React.MouseEvent<HTMLElement>) => {
          if (!nestedControl(event)) onClick?.(event);
        }}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || !emulateButton || event.target !== event.currentTarget) return;
          if (event.key === " ") event.preventDefault();
          if (event.key === "Enter" && !event.repeat) {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
        onKeyUp={(event: React.KeyboardEvent<HTMLElement>) => {
          onKeyUp?.(event);
          if (!event.defaultPrevented && emulateButton && event.target === event.currentTarget && event.key === " ") {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
      >
        {content}
      </Component>
    </Motion.Feedback>
  );
}

export interface CardActionProps {
  /** Where the card goes. With it the action is a link; without it, a button. */
  href?: string;
  /** Where a link opens, such as `_blank`. */
  target?: React.HTMLAttributeAnchorTarget;
  /** The link's relationship to the page it opens, such as `noopener`. */
  rel?: string;
  /** Called when the reader presses the action, or anywhere on the card outside its other controls. */
  onClick?: React.MouseEventHandler<HTMLElement>;
  /** Stops the action being used. It applies to a button, not a link. */
  disabled?: boolean;
  /** Names the action when its visible text is not enough. Keep the visible words in it. */
  "aria-label"?: string;
  className?: string;
  style?: React.CSSProperties;
  /** The visible words that name the action: usually the card's title. */
  children: React.ReactNode;
}

/**
 * The main action of an `InteractiveCard` that holds other controls. It is a
 * real link or button around the card's title, and its press area covers the
 * whole card; the card's other buttons and links stay above it and keep their
 * own actions. Use one to a card, inside the card's `Heading` or title `Text`.
 */
export function CardAction({ href, target, rel, onClick, disabled, className, style, children, ...otherProps }: CardActionProps) {
  const shared = { ...otherProps, onClick: onClick as React.MouseEventHandler<Element> | undefined, className: clsx(styles.action, className), style };
  // No press animation of its own: a transform here would shrink the press
  // area to the title, and the card already lifts.
  return href !== undefined ? (
    <AriaLink {...shared} href={href} target={target} rel={rel}>
      {children}
    </AriaLink>
  ) : (
    <AriaButton {...shared} isDisabled={disabled}>
      {children}
    </AriaButton>
  );
}
