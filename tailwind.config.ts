import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/**
 * Design tokens live as CSS variables in src/app/globals.css (light + dark).
 * Spacing uses Tailwind's 4px unit; components stick to even steps (2, 4, 6, 8 …) = an 8px rhythm.
 */
const v = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", md: "1.5rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        border: v("border"),
        input: v("input"),
        ring: v("ring"),
        background: v("background"),
        foreground: v("foreground"),
        surface: v("surface"),
        primary: { DEFAULT: v("primary"), foreground: v("primary-foreground") },
        muted: { DEFAULT: v("muted"), foreground: v("muted-foreground") },
        accent: { DEFAULT: v("accent"), foreground: v("accent-foreground") },
        popover: { DEFAULT: v("surface"), foreground: v("foreground") },
        card: { DEFAULT: v("surface"), foreground: v("foreground") },
        success: { DEFAULT: v("success"), soft: v("success-soft") },
        warn: { DEFAULT: v("warn"), soft: v("warn-soft") },
        danger: { DEFAULT: v("danger"), soft: v("danger-soft") },
        destructive: { DEFAULT: v("danger"), foreground: v("primary-foreground") },
      },
      borderRadius: { sm: "4px", DEFAULT: "6px", md: "6px", lg: "10px" },
      fontFamily: { sans: ["var(--font-geist-sans)", "var(--font-deva)", "var(--font-telu)", "var(--font-arab)", "system-ui", "sans-serif"] },
      fontSize: {
        // 1.25 modular scale from 16px
        xs: ["0.8rem", { lineHeight: "1.4" }],
        sm: ["0.875rem", { lineHeight: "1.5" }],
        base: ["1rem", { lineHeight: "1.6" }],
        lg: ["1.25rem", { lineHeight: "1.45" }],
        xl: ["1.5625rem", { lineHeight: "1.3" }],
        "2xl": ["1.953rem", { lineHeight: "1.2" }],
        "3xl": ["2.441rem", { lineHeight: "1.1" }],
        "4xl": ["3.052rem", { lineHeight: "1.05" }],
      },
      maxWidth: { prose: "68ch" },
    },
  },
  plugins: [animate],
};
export default config;
