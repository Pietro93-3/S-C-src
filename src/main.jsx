import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App.jsx";
window.__scVersione = import.meta.env.VERSIONE;   // la legge index.html
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
