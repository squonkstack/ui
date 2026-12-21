import type { Page } from "playwright";

/**
 * Wait until every finite, time-based CSS animation on the page (open/close
 * of overlays) has finished. Scroll-driven animations follow a scroll
 * position rather than the clock, so they never finish and are skipped.
 */
export async function settleAnimations(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => {
      if (animation.timeline && !(animation.timeline instanceof DocumentTimeline)) return true;
      const iterations = animation.effect?.getComputedTiming().iterations;
      return iterations === Infinity || animation.playState !== "running";
    })
  );
}
