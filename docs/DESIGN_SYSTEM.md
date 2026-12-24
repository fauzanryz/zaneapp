# Design System

## Status

This is an initial visual direction, not a final Figma specification. The project owner requested a black interface with gray helper text. The monochrome dark tokens and reusable card/button/text primitives are wired into `mobile/`; review accessibility contrast and device layouts before considering them final.

## Visual direction

- Use a black background, dark-gray cards, white primary text, and gray helper text.
- Keep the presentation calm and legible; use color only where it communicates status, such as destructive actions.
- Finance screens prioritize legibility and information hierarchy over decorative effects.
- Avoid generic dashboard templates, excessive gradients, overly dense cards, and decorative symbols that reduce clarity.
- Create depth with spacing, clear type hierarchy, subtle surface contrast, and visible borders; never depend on shadow alone against the black background.
- Use the shared raised-card and rounded-button treatments consistently, while reserving stronger emphasis for the primary information or action on each screen.
- The app currently uses a dark-only theme, independent of the device appearance setting.

## Monochrome semantic tokens

These values are implemented as CSS variables in `mobile/src/global.css`. They are starting points only; review contrast and actual device rendering before declaring them final.

| Token | Value | Intended use |
|---|---|---|
| `background` | `#000000` | Main screen surface |
| `foreground` | `#F7F7F7` | Primary text |
| `card` | `#121212` | Card surfaces |
| `primary` | `#F7F7F7` | Primary actions and emphasis |
| `secondary` | `#262626` | Secondary controls |
| `muted` | `#1C1C1C` | Subtle surfaces |
| `muted-foreground` | `#A8A8A8` | Helper and hint text |
| `border` | `#303030` | Dividers and outlines |
| `destructive` | `#E03C43` | Destructive/error feedback |

Components should consume semantic tokens rather than hardcoding colors.

## Typography

- Use a clear native sans-serif for labels, forms, data, and body text.
- A restrained serif may be used for selected display headings if legible on-device.
- Define a type scale and line heights centrally.
- Respect system font scaling; do not clip large accessibility text.
- Use tabular numerals for money, balances, and time where supported.

## Spacing, shape, and touch

- Define a consistent spacing scale (for example 4/8/12/16/24/32).
- Use rounded corners consistently; avoid a different radius on every card.
- Interactive targets should be at least 44x44 points where practical.
- Keep forms usable with one hand and account for safe areas, keyboard, and device insets.
- Avoid horizontal overflow on small Android and iPhone screens.

## Component guidance

Build/reuse accessible primitives for buttons, text fields, cards, list rows, badges, tabs, dialogs/sheets, empty states, loading indicators, error messages, and confirmation screens.

- Use React Native Reusables as a base, then apply custom styles and behavior.
- Every control must have a visible state for default, pressed, disabled, focused, and error where relevant.
- Destructive actions use explicit confirmation and a distinct visual treatment.
- Financial values include currency and sign/type context; color is never the only indicator.
- Charts need accessible text summaries and meaningful labels.

## Interaction patterns

- MVP bottom tabs are Beranda, Keuangan, Ibadah, and Profil. Assistant and Planner remain post-MVP.
- Bottom navigation uses icons without visible text labels; retain descriptive accessibility labels for every tab and a clear selected state.
- Use modal/sheet patterns for short creation/edit flows where they do not obscure important context.
- Preserve unsaved input when a network request fails.
- Confirm high-impact actions such as delete, account removal, and AI-proposed writes.
- Make loading/error/empty states calm and actionable.

## Accessibility and localization

- Primary language: Bahasa Indonesia. Keep user-facing text localizable; avoid hardcoded strings spread across components.
- Currency: IDR initially, formatted with Indonesian locale.
- Support screen readers, dynamic type, contrast, reduced motion, and keyboard navigation on web where applicable.
- Do not encode prayer names, categories, or status meaning through color alone.
- Date/time must use the user's timezone and locale settings.

## Visual QA

Check at minimum:

- Small Android phone, typical Android phone, and iPhone-sized layout.
- Dark theme.
- Large text and screen reader labels.
- Empty, long-text, loading, error, and populated states.
- Keyboard open, safe-area edges, and navigation transitions.
- Contrast of text/actions on every semantic surface.
