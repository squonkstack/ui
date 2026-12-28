"use client";

import { clsx } from "clsx";
import React, { useMemo } from "react";
import { theme as defaultTheme } from "../../../theme/theme";
import { SemanticSurface } from "../../../theme/semantic-surface";
import { derivedColorTokens } from "../../../theme/theme-css-vars";
import { toneProps, type ToneProps } from "../../../theme/tone";
import { purposeValue, useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { PolymorphicComponentProps } from "../../../types/polymorphic-types";
import {
  usePresentation,
  type Register,
} from "../../style/presentation/presentation";
import styles from "./card.module.css";
import type { SquonkTheme } from "../../../theme/theme-context";
import { Motion } from "../../animation/motion/motion";

export type CardVariant = "elevated" | "outlined" | "filled" | "featured";

/** The tones every theme has. Any other tone is the key of a colour the theme added. */
export type CardTone = "neutral" | "primary" | "success" | "warning" | "error" | "info";

export type CardProps<E extends React.ElementType = "section"> =
  PolymorphicComponentProps<
    E,
    {
      /** Visual style.
       *  - `outlined` (default): bordered card on the page background.
       *  - `elevated`: borderless card with a soft drop shadow.
       *  - `filled`: card on the raised surface background, no border.
       *  - `featured`: inverse high-contrast card (ink background, light
       *    text, popping shadow) — for marking the "recommended" option
       *    in a comparison group. */
      variant?: CardVariant;
      /** Washes the card in a tone's colour, to show whose it is or what
       *  kind of thing it holds: a built-in tone, or the key of a colour the
       *  theme added. The text keeps its contrast on the wash. A `featured`
       *  card ignores it. Leave it out for the plain surface. */
      tone?: CardTone | (string & {});
      /** Marks the card as waiting for the person, such as one that holds a
       *  question only they can answer: a still, heavier edge in the
       *  theme's attention colour, outside the card's own. It never moves,
       *  so it reads apart from `Motion.Orbit`, which says work is under
       *  way. Say what it waits for in the card's own words too: the edge
       *  alone tells a screen reader nothing. */
      attention?: boolean;
      /** Card content. Lay it out with a `VStack`, `HStack`, `Grid` or `Block`. */
      children?: React.ReactNode;
    }
  >;

/** The wash the theme derived for `tone`, if it has that tone. */
const toneWash = (theme: SquonkTheme, tone: string): string | undefined => {
  const palettes: Record<string, { wash: string } | undefined> = derivedColorTokens(theme).tone;
  return palettes[tone]?.wash;
};

// Must match the backgrounds in card.module.css: SemanticSurface checks the
// text inside against this colour.
export const cardBackground = (theme: SquonkTheme, variant: CardVariant, tone?: string): string =>
  variant === "featured" ? purposeValue(theme, "roles.color.inverseSurface")
    : (tone && toneWash(theme, tone))
      || (variant === "filled" ? purposeValue(theme, "roles.color.page") : purposeValue(theme, "roles.color.surface"));

/**
 * What a card spreads on its root for a `tone`: the `--tone-*` properties
 * pointed at that tone's palette, for the one `[data-tone]` rule in
 * card.module.css. Nothing without a tone.
 */
export const cardToneProps = (tone: string | undefined): Partial<ToneProps> =>
  tone ? toneProps(tone, []) : {};

export const cardVariantStyles = (
  theme: SquonkTheme,
  variant: CardVariant
): Record<string, string> => {
  const p = (path: Parameters<typeof purposeValue>[1]) => purposeValue(theme, path);
  const map: Record<CardVariant, Record<string, string>> = {
    elevated: {
      backgroundColor: p("roles.color.surface"),
      color: p("roles.color.onSurface"),
      boxShadow: p("roles.elevation.soft"),
    },
    outlined: {
      backgroundColor: p("roles.color.surface"),
      color: p("roles.color.onSurface"),
      border: `${p("roles.border.width")} solid ${p("roles.color.outline")}`,
    },
    filled: {
      backgroundColor: p("roles.color.page"),
      color: p("roles.color.onPage"),
    },
    featured: {
      backgroundColor: p("roles.color.inverseSurface"),
      color: p("roles.color.onInverseSurface"),
      border: `${p("roles.border.width")} solid ${p("roles.color.inverseSurface")}`,
      boxShadow: p("components.card.featuredElevation"),
    },
  };
  return map[variant];
};

/**
 * Padding cascade for cards. The Card adapts its internal padding to the
 * register set by an ancestor `Presentation` (or `Section`) — `compact`
 * cards live in dense UIs, `hero` cards anchor the marketing top-of-page.
 */
/** Default-theme values retained for consumers of this export. */
export const cardPaddingByRegister: Record<Register, string> = defaultTheme.presentation.cardPadding;

/**
 * `Card` is a static visual container — a themed box with a variant-driven
 * border, background, and shadow. It exposes **no layout knobs**: padding,
 * radius, and shadow are theme-driven; the internal padding step adapts to
 * the ambient `Presentation` register. If a subtree needs different chrome,
 * wrap it in a `ThemeModifier`. Use a `VStack`, `HStack`, `Grid`, or `Block` inside to
 * control the arrangement of children.
 *
 * For the hover-lift "this card responds to pointing at it" behaviour, use
 * `InteractiveCard`. For a fully clickable card, wrap an `InteractiveCard`
 * in a `Link` (or use `as="a" href="…"`).
 */
export function Card<E extends React.ElementType = "section">({
  as,
  children,
  variant = "outlined",
  tone,
  attention = false,
  className,
  style,
  ...otherProps
}: CardProps<E>) {
  const Component = as || "section";
  const register = usePresentation();
  const background = useMemo(() => (theme: SquonkTheme) => cardBackground(theme, variant, tone), [variant, tone]);
  const themeVars = useThemeCssVars();
  const toned = cardToneProps(tone);

  // Feedback fades a card's colours when its theme or variant changes.
  return (
    <Motion.Feedback>
      <Component
        className={clsx(styles.root, className)}
        style={{ ...themeVars.style, "--card-padding": `var(--squonk-presentation-card-padding-${register})`, ...toned.style, ...style }}
        data-variant={variant}
        data-tone={toned["data-tone"]}
        data-attention={attention || undefined}
        {...otherProps}
      >
        {themeVars.provide(<SemanticSurface background={background}>{children}</SemanticSurface>)}
      </Component>
    </Motion.Feedback>
  );
}
