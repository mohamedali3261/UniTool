import { createRoot } from "react-dom/client";
import PalettePreviewPage from "./PreviewPage";
import "../../index.css";
import "../../styles/site-appearance.css";
import "../../components/color-inspector.css";
import "./colors.css";
import "./website-preview.css";
import "./preview-page.css";

createRoot(document.getElementById("root")!).render(<PalettePreviewPage />);
