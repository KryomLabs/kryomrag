"use client";

import { Button, Icon } from "@kryomrag/ui";

const THEME_KEY = "kryomrag-theme";

function applyTheme(theme: "light" | "dark") {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
}

export function ThemeToggle() {
  function toggleTheme() {
    const current = document.documentElement.dataset.theme;
    applyTheme(current === "dark" ? "light" : "dark");
  }

  return (
    <Button
      aria-label="Switch color theme"
      className="text-muted"
      onClick={toggleTheme}
      size="icon"
      title="Switch color theme"
      variant="ghost"
    >
      <Icon className="dark:hidden" name="moon" size={17} />
      <Icon className="hidden dark:block" name="sun" size={17} />
    </Button>
  );
}
