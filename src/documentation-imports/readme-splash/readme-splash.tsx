import { SquonkThemeProvider } from "../../theme/theme-provider";
import { ThemeCluster } from "../landing/theme-cluster";
import styles from "./readme-splash.module.css";

/**
 * The README hero: the introduction page's theme cluster, in the dark of
 * each example theme, with the coloured glow left out so the canvas outside
 * the cards is empty. `scripts/generate-readme-media.mjs` screenshots it.
 */
export function ReadmeSplash() {
  return (
    <div id="readme-splash" className={styles.root}>
      <SquonkThemeProvider mode="dark" motion="none">
        <ThemeCluster backdrop={false} />
      </SquonkThemeProvider>
    </div>
  );
}
