/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        paper: "#fffdf6",
        ink: "#14283a",
        muted: "#4d6070",
        faint: "#5f7080",
        accent: "#c8372d",
        mint: "#3fdd8f",
        ghgreen: "#2da44e",
        inkmuted: "#b9c4cc",
        hire: "#f0b429",
        dot: "#d9dcd6",
      },
      fontFamily: {
        sans: ["Overlock", '"Trebuchet MS"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      boxShadow: {
        "offset-sm": "3px 3px 0 rgba(20,40,58,.2)",
        offset: "4px 4px 0 rgba(20,40,58,.12)",
        "offset-lg": "6px 6px 0 rgba(20,40,58,.15)",
        "offset-hover": "6px 8px 0 rgba(20,40,58,.18)",
        chip: "3px 3px 0 rgba(20,40,58,.1)",
      },
      typography: {
        DEFAULT: {
          css: {
            "code::before": {
              content: '""',
            },
            "code::after": {
              content: '""',
            },
          },
        },
        harbour: {
          css: {
            "--tw-prose-body": "#14283a",
            "--tw-prose-headings": "#14283a",
            "--tw-prose-lead": "#4d6070",
            "--tw-prose-links": "#c8372d",
            "--tw-prose-bold": "#14283a",
            "--tw-prose-counters": "#4d6070",
            "--tw-prose-bullets": "#c8372d",
            "--tw-prose-hr": "#d9dcd6",
            "--tw-prose-quotes": "#14283a",
            "--tw-prose-quote-borders": "#c8372d",
            "--tw-prose-captions": "#5f7080",
            "--tw-prose-code": "#c8372d",
            "--tw-prose-pre-code": "#fffdf6",
            "--tw-prose-pre-bg": "#14283a",
            "--tw-prose-th-borders": "#d9dcd6",
            "--tw-prose-td-borders": "#d9dcd6",
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
