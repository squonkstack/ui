import { createRoot } from "react-dom/client";
import { ReadmeSplash } from "../../src/documentation-imports/readme-splash/readme-splash";
import "../../src/fonts.css";
import "../../src/theme/tokens.css";

const root = document.getElementById("root");
if (!root) throw new Error("README splash root is missing");
createRoot(root).render(<ReadmeSplash />);
