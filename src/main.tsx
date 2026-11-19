import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./app.css";
import { isNative } from "./native";
if (isNative) document.documentElement.dataset.native = "true";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
