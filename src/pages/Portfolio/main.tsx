import { createRoot } from "react-dom/client";
import PortfolioPage from "./index";
import "../../index.css";
import "../../styles/site-appearance.css";
import "../../components/color-inspector.css";
import "./portfolio.css";
import "./preview-lab.css";

createRoot(document.getElementById("root")!).render(<PortfolioPage />);
