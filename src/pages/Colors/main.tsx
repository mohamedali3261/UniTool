import { createRoot } from "react-dom/client";
import ColorsPage from "./index";
import "../../index.css";
import "../../styles/site-appearance.css";
import "../../components/color-inspector.css";
import "./colors.css";
import "./website-preview.css";
import "./saved-palettes.css";
import "./templates.css";
import "./website-templates.css";

createRoot(document.getElementById("root")!).render(<ColorsPage />);
