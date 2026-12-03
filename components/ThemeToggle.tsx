"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const sync = () => setLight(document.documentElement.dataset.theme === "light");
    sync(); window.addEventListener("finguard-theme", sync);
    return () => window.removeEventListener("finguard-theme", sync);
  }, []);
  return <button className="btn btn-ghost !px-3 !py-2" aria-label={light ? "Switch to dark mode" : "Switch to light mode"} title={light ? "Switch to dark mode" : "Switch to light mode"} onClick={() => {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("finguard.theme", next); } catch { /* Theme still works without storage. */ }
    setLight(!light); window.dispatchEvent(new Event("finguard-theme"));
  }}>{light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}<span className="hidden text-xs sm:inline">{light ? "Dark" : "Light"}</span></button>;
}
