import { createRoot } from "react-dom/client";
import "./styles.css";
import "./lib/pwa"; // registers the service worker and listens for the install prompt early
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);
