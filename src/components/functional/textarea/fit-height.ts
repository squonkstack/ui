import React from "react";

/** Textareas waiting for a font to fit again. */
const waiting = new WeakSet<HTMLTextAreaElement>();

/**
 * Fits a textarea's border box to its content; `rows` sets the floor. A fit
 * made while a font is loading is made again once it's here, because the
 * words may wrap differently in it.
 */
export function fitHeight(el: HTMLTextAreaElement) {
  // Measuring collapses the box for a moment. Hold what is around it at its
  // height meanwhile, or whatever scrolls there grows, is cut and jumps.
  const around = el.parentElement;
  const held = around?.style.minHeight ?? "";
  if (around) around.style.minHeight = getComputedStyle(around).height;
  el.style.height = "auto";
  const { borderTopWidth, borderBottomWidth } = getComputedStyle(el);
  el.style.height = `${el.scrollHeight + parseFloat(borderTopWidth) + parseFloat(borderBottomWidth)}px`;
  if (around) around.style.minHeight = held;

  // Measuring is what starts a font loading, so ask afterwards. `ready` rather
  // than the `loadingdone` event, which Safari doesn't always send.
  const fonts = el.ownerDocument.fonts as FontFaceSet | undefined;
  if (fonts?.status !== "loading" || waiting.has(el)) return;
  waiting.add(el);
  void fonts.ready.then(() => requestAnimationFrame(() => {
    waiting.delete(el);
    // While hidden there is nothing to measure.
    if (el.offsetWidth) fitHeight(el);
  }));
}

/** Fits the textarea again whenever its width changes, because its words wrap differently then. */
export function useRefitOnWidth(ref: React.RefObject<HTMLTextAreaElement | null>, enabled = true) {
  React.useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === "undefined") return;
    let width: number | undefined;
    let frame = 0;
    const watch = new ResizeObserver(([entry]) => {
      const next = entry.borderBoxSize[0].inlineSize;
      if (next === width) return; // Only the height changed, which is our own doing.
      width = next;
      cancelAnimationFrame(frame);
      // While hidden there is nothing to measure; showing it changes the width again.
      if (!next) return;
      // Resizing what is being observed from in here would be a ResizeObserver loop error.
      frame = requestAnimationFrame(() => fitHeight(el));
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref, enabled]);
}
