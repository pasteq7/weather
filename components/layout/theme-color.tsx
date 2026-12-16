import { useEffect } from 'react';
import { useTheme } from 'next-themes';

// Keep in sync with --background in app/globals.css.
const THEME_COLORS = {
  light: '#f2f4f8',
  dark: '#171d29',
} as const;

/** Matches the installed app's title bar (and mobile browser UI) to the active theme. */
export function ThemeColor() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const color = resolvedTheme === 'light' ? THEME_COLORS.light : THEME_COLORS.dark;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [resolvedTheme]);

  return null;
}
