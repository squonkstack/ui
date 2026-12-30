import React from "react";

/** Fits a textarea's border box to its content; `rows` sets the floor. */
export function fitHeight(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  const { borderTopWidth, borderBottomWidth } = getComputedStyle(el);
  el.style.height = `${el.scrollHeight + parseFloat(borderTopWidth) + parseFloat(borderBottomWidth)}px`;
}

/** Fits the textarea again when its width changes or a font arrives, because its words wrap differently then. */
export function useRefitOnWrap(ref: React.RefObject<HTMLTextAreaElement | null>, enabled = true) {
  React.useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === "undefined") return;
    let width: number | undefined;
    let frame = 0;
    // Resizing what is being observed from inside the observer would be a ResizeObserver loop error.
    const refit = () => {
      cancelAnimationFrame(frame);
      // While hidden there is nothing to measure; showing it changes the width again.
      if (width) frame = requestAnimationFrame(() => fitHeight(el));
    };
    const watch = new ResizeObserver(([entry]) => {
      const next = entry.borderBoxSize[0].inlineSize;
      if (next === width) return; // Only the height changed, which is our own doing.
      width = next;
      refit();
    });
    watch.observe(el);
    const { fonts } = el.ownerDocument;
    fonts.addEventListener("loadingdone", refit);
    return () => {
      watch.disconnect();
      fonts.removeEventListener("loadingdone", refit);
      cancelAnimationFrame(frame);
    };
  }, [ref, enabled]);
}
