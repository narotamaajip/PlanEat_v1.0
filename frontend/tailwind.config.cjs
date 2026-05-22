/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      "colors": {
              "on-surface-variant": "#4c4546",
              "outline-variant": "#cfc4c5",
              "outline": "#7e7576",
              "surface-container-lowest": "#ffffff",
              "inverse-on-surface": "#f0f1f2",
              "on-tertiary-container": "#778781",
              "error-container": "#ffdad6",
              "on-background": "#191c1d",
              "on-secondary-container": "#5d6478",
              "tertiary-fixed-dim": "#bacac3",
              "background": "#f8f9fa",
              "tertiary": "#000000",
              "surface-container": "#edeeef",
              "on-tertiary": "#ffffff",
              "surface-bright": "#f8f9fa",
              "on-primary": "#ffffff",
              "on-primary-container": "#848484",
              "primary-container": "#1b1b1b",
              "on-tertiary-fixed": "#101e1a",
              "inverse-surface": "#2e3132",
              "surface-container-highest": "#e1e3e4",
              "on-primary-fixed-variant": "#474747",
              "on-surface": "#191c1d",
              "secondary-fixed-dim": "#bfc6dd",
              "inverse-primary": "#c6c6c6",
              "on-secondary-fixed-variant": "#3f4759",
              "surface-tint": "#5e5e5e",
              "secondary": "#575e72",
              "surface": "#f8f9fa",
              "tertiary-container": "#101e1a",
              "on-secondary-fixed": "#141b2c",
              "surface-container-high": "#e7e8e9",
              "on-tertiary-fixed-variant": "#3b4a44",
              "primary-fixed-dim": "#c6c6c6",
              "on-primary-fixed": "#1b1b1b",
              "on-error-container": "#93000a",
              "tertiary-fixed": "#d5e6df",
              "surface-variant": "#e1e3e4",
              "surface-dim": "#d9dadb",
              "surface-container-low": "#f3f4f5",
              "primary-fixed": "#e2e2e2",
              "secondary-container": "#dbe2fa",
              "on-error": "#ffffff",
              "secondary-fixed": "#dbe2fa",
              "on-secondary": "#ffffff",
              "primary": "#000000",
              "error": "#ba1a1a"
      },
      "borderRadius": {
              "DEFAULT": "0.25rem",
              "lg": "0.5rem",
              "xl": "0.75rem",
              "full": "9999px"
      },
      "spacing": {
              "margin": "24px",
              "gutter": "16px",
              "unit": "4px",
              "container-max": "1280px"
      },
      "fontFamily": {
              "code-md": ["Space Grotesk"],
              "body-md": ["Inter"],
              "body-lg": ["Inter"],
              "headline-md": ["Space Grotesk"],
              "label-sm": ["Space Grotesk"],
              "headline-lg": ["Space Grotesk"]
      },
      "fontSize": {
              "code-md": ["14px", { "lineHeight": "1.5", "letterSpacing": "0.02em", "fontWeight": "500" }],
              "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }],
              "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }],
              "headline-md": ["24px", { "lineHeight": "1.2", "fontWeight": "600" }],
              "label-sm": ["12px", { "lineHeight": "1", "fontWeight": "700" }],
              "headline-lg": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "700" }]
      }
    }
  },
  plugins: [],
}
