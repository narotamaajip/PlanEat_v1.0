---
name: Mono-Chroma Light
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#4c4546'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#7e7576'
  outline-variant: '#cfc4c5'
  surface-tint: '#5e5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1b1b1b'
  on-primary-container: '#848484'
  inverse-primary: '#c6c6c6'
  secondary: '#575e72'
  on-secondary: '#ffffff'
  secondary-container: '#dbe2fa'
  on-secondary-container: '#5d6478'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#101e1a'
  on-tertiary-container: '#778781'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c6'
  on-primary-fixed: '#1b1b1b'
  on-primary-fixed-variant: '#474747'
  secondary-fixed: '#dbe2fa'
  secondary-fixed-dim: '#bfc6dd'
  on-secondary-fixed: '#141b2c'
  on-secondary-fixed-variant: '#3f4759'
  tertiary-fixed: '#d5e6df'
  tertiary-fixed-dim: '#bacac3'
  on-tertiary-fixed: '#101e1a'
  on-tertiary-fixed-variant: '#3b4a44'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.2'
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  code-md:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.5'
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Space Grotesk
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1'
spacing:
  unit: 4px
  gutter: 16px
  margin: 24px
  container-max: 1280px
---

## Brand & Style

This design system is a sophisticated interpretation of the command-line interface, reimagined for a modern, high-productivity light mode environment. It targets technical professionals, developers, and data analysts who value clarity and precision over decorative flourish.

The style is a blend of **Minimalism** and **Modern Brutalism**. It prioritizes a "white-space-as-structure" philosophy, where the absence of depth (no shadows or gradients) creates a focused, distraction-free workspace. The aesthetic is clinical yet approachable, evoking an emotional response of organized efficiency and intellectual rigor. Every pixel serves a functional purpose, utilizing sharp geometry to establish a rigid, dependable hierarchy.

## Colors

The palette is anchored by a dominant **White (#FFFFFF)** background to maximize readability and "airiness." Contrast is driven by **Pure Black (#000000)** for primary text and structural borders, ensuring a terminal-like punch.

Accents are strictly reserved for functional signaling (status, selection, or category) using a trio of desaturated pastels:
- **Soft Blue (Sky):** Used for primary actions and focus states.
- **Mint:** Used for success indicators and "active" system logs.
- **Lavender:** Used for secondary highlights and metadata tagging.

Background layers use a very subtle **Neutral Gray (#F9FAFB)** to distinguish between the primary canvas and secondary utility panels without breaking the high-contrast aesthetic.

## Typography

This design system utilizes a dual-font strategy to balance technical utility with modern readability.

**Space Grotesk** serves as the structural backbone. It is used for headlines and all "technical" UI elements (labels, buttons, and data readouts). Its geometric, monospaced-adjacent aesthetic reinforces the terminal theme.

**Inter** is utilized for body copy and long-form content. Its neutral, systematic design ensures high legibility and prevents the interface from feeling overly "mechanical" during extended reading.

All labels and technical data should be set in Space Grotesk with slightly increased letter spacing to mimic the rhythmic feel of a typewriter or terminal output.

## Layout & Spacing

The layout follows a **Fixed Grid** model based on a strict 4px baseline. This "step-based" rhythm ensures that all elements align perfectly to a virtual matrix, reflecting the grid-based nature of a terminal.

Main content areas are housed within a 12-column grid. Borders are used instead of margins to define sections, creating a "boxed" or "tiled" appearance. Information density should be kept high, but with generous outer margins (24px) to prevent the interface from feeling cramped. Elements should prefer "snapping" to the grid rather than fluidly stretching, maintaining the integrity of the rigid layout.

## Elevation & Depth

This design system explicitly rejects the concept of Z-axis depth. There are **no shadows, no blurs, and no gradients.**

Hierarchy is established exclusively through:
1.  **Bold Borders:** 1px or 2px solid black strokes define the perimeter of all containers and interactive elements.
2.  **Tonal Backgrounds:** Subtle pastel fills indicate that an element is hovered, selected, or prioritized.
3.  **Inversion:** High-priority actions (like primary buttons) use a solid black fill with white text, effectively "inverting" the standard terminal look.
4.  **Layering:** Modals or overlays do not float with shadows; instead, they are treated as "draw-overs" with thick black borders that cut through the background content.

## Shapes

The shape language is strictly **Sharp (0px radius)**. 

Every button, input field, card, and dropdown menu must have 90-degree corners. This reinforces the architectural and technical nature of the system. Visual interest is generated through the interplay of vertical and horizontal lines rather than organic curves. This uncompromising geometry ensures the UI feels like a precision instrument.

## Components

### Buttons
Buttons are rectangular with a 1px solid black border. 
- **Primary:** Solid black background, white text. No hover shadow; hover state should slightly shift the background to a dark gray or use a "mint" border.
- **Secondary:** White background, black text, 1px border. Hover state fills the background with a pastel accent (Sky or Lavender).

### Inputs & Text Fields
Fields are defined by a bottom-only 2px black border or a full 1px box. Focus states should be indicated by a solid pastel background fill (Sky) rather than a glow or color change of the border.

### Chips & Tags
Small rectangular boxes with 1px borders. Use pastel backgrounds (Mint for "Success", Lavender for "Info") with black text to categorize data without overwhelming the visual hierarchy.

### Lists
List items are separated by 1px horizontal lines. Active items are highlighted with a full-width pastel background. Use monospaced numerals or symbols (e.g., `>`) as bullets to lean into the terminal aesthetic.

### Cards
Cards are simple boxes with 1px borders. They do not use padding-based "breathing room" to separate them from the background; instead, they sit flush against each other in a tiled configuration.

### Terminal Console (Custom Component)
A dedicated area for system logs or output, using a light gray background (#F3F4F6) and Space Grotesk text, strictly adhering to a 1.5 line height for maximum scanability.