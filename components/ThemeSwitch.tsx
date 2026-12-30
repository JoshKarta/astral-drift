"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_THEME,
  getTheme,
  subscribeToTheme,
  switchTheme,
} from "@/lib/theme";

/** Switches between the site colours and the pixel lake. */
export default function ThemeSwitch() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getTheme,
    () => DEFAULT_THEME,
  );
  const isLake = theme === "lake";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLake}
      aria-label="Pixel lake theme"
      title={isLake ? "Switch to site colours" : "Switch to pixel lake"}
      onClick={() => switchTheme(isLake ? "site" : "lake")}
      className="theme-switch"
    >
      <span aria-hidden className="theme-switch-knob" />
      <span aria-hidden className="theme-switch-letter">
        A
      </span>
      <span aria-hidden className="theme-switch-capybara" />
    </button>
  );
}
