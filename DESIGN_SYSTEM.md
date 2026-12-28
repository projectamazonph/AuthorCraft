# AuthorCraft Design System

Status: current for v0.1.0. Last updated: December 2026.
Repository: github.com/projectamazonph/AuthorCraft. License: MIT. Author: Ryan Roland Dabao.

AuthorCraft is a local-first, AI-assisted ebook authoring desktop app for solo authors, coaches,
and creators. The interface should feel like warm paper with sharp ink: quiet surfaces, one
orange accent, clear type, and no decoration that competes with the manuscript. Every value in
this document comes from the token source or from shipped v0.1.0 styles.

## 1. Source of truth and generation pipeline

`tokens/authorcraft.tokens.json` is the only place where raw design values are authored.
`src/styles/tokens.css` is generated from it. Never hand-edit the generated file.

```text
tokens/authorcraft.tokens.json
        |
        | pnpm tokens:build
        v
scripts/build-tokens.mjs (Style Dictionary v5)
        |
        | name/kebab, format authorcraft/css-tokens, sorted :root variables
        v
src/styles/tokens.css (generated, committed)
        |
        v
src/styles/global.css  ->  src/app/App.css and component styles
```

- The generator reads `tokens/**/*.tokens.json`, registers a custom CSS format, writes a
  generated-file header, and emits `--<path-joined-by-hyphens>` variables on `:root`.
- `src/styles/tokens.css` is committed so the app, tests, and CI do not rebuild tokens first.
- `stylelint.config.mjs` ignores `src/styles/tokens.css` because that file must contain raw
  color and shadow values. Every other stylesheet is checked against the token rules.
- The web CI job (`.github/workflows/ci.yml`) runs a token drift check so a token edit
  without regenerated CSS fails.

To change a token: edit the JSON, run `pnpm tokens:build`, run `pnpm lint:css`, then run
`pnpm check` before committing both files.

## 2. Color tokens

All color usage in component CSS must reference these variables. Values below are copied from
the token source.

| CSS variable | Value | Intended use |
| --- | --- | --- |
| `--color-surface-base` | `#FAF7F2` | App background, editor canvas, preview background |
| `--color-surface-raised` | `#FFFFFF` | Top bar, sidebar, assistant pane, status bar, dialog, secondary button |
| `--color-surface-sunken` | `#F0EBE3` | Hover fill for list rows and ghost controls |
| `--color-text-primary` | `#1A1A1A` | Primary ink, headings, prose, text on accent fills |
| `--color-text-secondary` | `#5C5C5C` | Supporting text, status bar, ghost labels, hints on dialogs |
| `--color-text-muted` | `#8A8A8A` | Sidebar section labels, eyebrows, placeholders, sidebar hints |
| `--color-text-inverse` | `#FFFFFF` | Light text for dark or saturated fills when contrast passes |
| `--color-accent-base` | `#FF6B35` | Primary button fill, active border, focus ring, caret |
| `--color-accent-hover` | `#E55A28` | Primary button hover fill and border |
| `--color-accent-subtle` | `#FFE4D9` | Active row fill, notice banner, icon discs, selection, version pill |
| `--color-border-subtle` | `#E5E0D7` | Section dividers, secondary button border, card and dialog borders |
| `--color-border-strong` | `#1A1A1A` | Secondary button hover border |
| `--color-status-success` | `#2E7D4F` | Save confirmation text; success states |
| `--color-status-warning` | `#B45309` | Warning states (reserved; not used in v0.1 CSS) |
| `--color-status-danger` | `#B91C1C` | Error and destructive states (reserved in v0.1 CSS) |
| `--color-status-info` | `#1E5A8A` | Informational states (reserved; not used in v0.1 CSS) |

Contrast rules that follow from these values:

- Primary text on the accent fill is required for primary buttons: `#1A1A1A` on `#FF6B35`
  is 6.14:1. Inverse white on the accent is 2.84:1 and fails for text, so never use it there.
- Muted text fails 4.5:1 on base, raised, and sunken surfaces. Use it only where the project
  accepts that debt, and never as the sole carrier of required information. See
  `docs/ACCESSIBILITY.md` for the measured ratios and the open gap.
- Full contrast tables, state rules, and known gaps live in `docs/ACCESSIBILITY.md`.

## 3. Typography

Fonts are self-hosted through `@fontsource/space-grotesk` and `@fontsource/jetbrains-mono`.
Space Grotesk is used for display and body copy. JetBrains Mono is used for chapter indices,
the book-title eyebrow, status bar, dialog metadata, and Markdown preview.

| CSS variable | Value | Rule |
| --- | --- | --- |
| `--font-family-display` | `"Space Grotesk", system-ui, sans-serif` | Headings, brand, chapter title, empty-state titles |
| `--font-family-body` | `"Space Grotesk", system-ui, sans-serif` | Body copy, buttons, inputs, prose |
| `--font-family-mono` | `"JetBrains Mono", ui-monospace, monospace` | Indices, metadata, status, previews |

The fallback names exist only inside the generated family tokens. Component CSS never writes
its own stack: every `font-family` declaration must be `var(--font-family-display)`,
`var(--font-family-body)`, or `var(--font-family-mono)`. Inter and system-only stacks are banned.

| CSS variable | Value | Typical role |
| --- | --- | --- |
| `--font-size-xs` | `12px` | Sidebar labels, eyebrow, pill, status bar, dialog hint, preview |
| `--font-size-sm` | `14px` | Buttons, list rows, sidebar hints, notices, empty-state compact copy |
| `--font-size-base` | `16px` | Document default, top bar title, compact empty-state title |
| `--font-size-lg` | `18px` | Brand name, editor prose |
| `--font-size-xl` | `24px` | Empty-state title, dialog title |
| `--font-size-2xl` | `32px` | Chapter title input |
| `--font-size-3xl` | `48px` | Reserved for large display moments |
| `--font-size-4xl` | `64px` | Reserved for hero or cover surfaces |

| CSS variable | Value | Allowed use |
| --- | --- | --- |
| `--font-weight-regular` | `400` | Long-form prose and default body text |
| `--font-weight-medium` | `500` | Buttons, book titles, top bar title, list emphasis |
| `--font-weight-bold` | `700` | Headings, section labels, chapter title, brand |

Weight `600` and all other numeric weights are banned. Line heights are
`--font-line-height-tight` (`1.2`) for headings, labels, and buttons,
`--font-line-height-normal` (`1.5`) for body and UI copy, and `--font-line-height-relaxed`
(`1.7`) for editor prose and Markdown preview body copy where long reading matters.

Letterspacing is applied sparingly: `-0.01em` on brand and empty-state titles, `-0.02em` on
the chapter title, and `0.08em` on uppercase mono or sidebar section labels. Do not add
tracking to body copy.

Type in use: the chapter title is 32px bold at 1.2, capped inside a 720px editor column. Prose
is 18px regular at 1.7 inside the same column. Buttons are 14px medium at 1.2. Uppercase
labels are always paired with letterspacing so they do not look cramped.

## 4. Spacing

The scale is 4px based and skips intermediate steps. No token exists for 20px, 28px, or 40px.

| CSS variable | Value | CSS variable | Value |
| --- | --- | --- | --- |
| `--space-0` | `0px` | `--space-6` | `24px` |
| `--space-1` | `4px` | `--space-8` | `32px` |
| `--space-2` | `8px` | `--space-12` | `48px` |
| `--space-3` | `12px` | `--space-16` | `64px` |
| `--space-4` | `16px` | `--space-24` | `96px` |
|  |  | `--space-32` | `128px` |

Use tokens for padding, margin, and gap. Common shipped patterns: sidebar padding 16px/12px,
editor padding 32px 32px 64px, dialog padding 24px, button padding 8px 12px, ghost button
padding 4px 8px, list row padding 8px 12px, and section gap 24px. Fixed structural dimensions
such as the 276px sidebar, 304px assistant pane, 720px editor measure, 1px borders, and viewport
units are written directly in CSS because they are layout constraints, not spacing steps.

## 5. Radius, shadow, and motion

| Radius token | Value | Use |
| --- | --- | --- |
| `--radius-none` | `0px` | Sharp corners when a surface must read as editorial |
| `--radius-sm` | `4px` | Icon buttons, book-title hover field |
| `--radius-md` | `8px` | Buttons, list rows, inputs, Markdown preview |
| `--radius-lg` | `12px` | Export dialog, compact empty state |
| `--radius-full` | `9999px` | Version pill, empty-state icon disc |

| Shadow token | Value | Use |
| --- | --- | --- |
| `--shadow-sm` | `0 1px 2px rgba(0, 0, 0, 0.06)` | Small raised elements |
| `--shadow-md` | `0 2px 8px rgba(0, 0, 0, 0.08)` | Floating menus or popovers |
| `--shadow-lg` | `0 8px 24px rgba(0, 0, 0, 0.12)` | Modal surfaces; v0.1 uses it on the export dialog |

Shadows are never stacked and never hand-written in component CSS. Put one token in
`box-shadow` or none. Hierarchy comes from surface tone and borders first.

| Motion token | Value | Use |
| --- | --- | --- |
| `--motion-duration-fast` | `120ms` | Hover and focus color changes, list and button transitions |
| `--motion-duration-base` | `200ms` | Standard enter and exit for small elements |
| `--motion-duration-slow` | `320ms` | Larger surface changes such as dialogs |
| `--motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default easing |
| `--motion-easing-emphasized` | `cubic-bezier(0.3, 0, 0, 1)` | Deliberate arrival of a changed state |
| `--motion-easing-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Elements leaving the view |

Motion is functional, short, and never required to understand state. In v0.1 only color
transitions on buttons, list rows, and the book-title hover field use motion. No keyframes or
animation library ship. `src/styles/global.css` reduces all animation and transition durations
to 0.01ms, limits iteration to one, and forces `scroll-behavior: auto` under
`prefers-reduced-motion: reduce`.

## 6. Component conventions

- `Button` variants are `primary` for the single main action in a region, `secondary` for
  alternate actions, and `ghost` for low-emphasis creation or dismiss actions. Labels are three
  words or fewer. Full props, states, and accessibility notes are in `docs/UI_COMPONENTS.md`.
- `EmptyState` explains why a region has no content and offers at most one next action. Use
  the default tone for a main pane and `compact` for a narrow side panel.
- Layout regions are the top bar, notice banner, workspace (sidebar, editor pane, assistant
  pane), status bar, and overlays. They are documented with wireframes in
  `docs/UI_WIREFRAMES.md`.
- The export dialog is built in `src/app/App.tsx` from layout CSS, not from a shared component.
  Its visual and behavior contract is recorded in `docs/UI_COMPONENTS.md`.
- Status is communicated with text and position, not color alone. The save label uses the
  success color and explicit wording ("Saving", "Saved to this device").
- The interface has no glass panels, decorative gradients, blurred layers, or emoji. Warm
  paper surfaces, ink type, and one accent carry the look.

## 7. Icon and font rules

- Icons come only from `@phosphor-icons/react` and always use `weight="light"`.
- Shipped sizes are 14px (inline controls such as plus and close), 16px (button leading icons,
  dialog close), 18px (brand feather), 24px (assistant empty state), and 32px (main empty
  states). Match those sizes instead of inventing new ones.
- Icons are never the only label for a control unless the button has an `aria-label`. Decorative
  icons sit inside a wrapper marked `aria-hidden="true"` so screen readers skip them.
- Emoji are banned in UI copy and as icon substitutes. Do not mix icon families.
- Fonts load only from the self-hosted `@fontsource` packages. Do not add Google Fonts links,
  CDN font requests, Inter, or a system-only stack.

## 8. Hard bans

| Banned | Reason | Enforcement |
| --- | --- | --- |
| Hex colors and named colors in component CSS | Tokens are the only palette | Stylelint `color-no-hex`, `color-named: never` |
| `rgb`, `rgba`, `hsl`, `hsla`, `oklch`, `lab` in component CSS | Raw color creation outside tokens | Stylelint `function-disallowed-list` |
| Gradients (`linear-gradient`, `radial-gradient`, `conic-gradient`) | Decorative noise, not part of the brand | Stylelint `function-disallowed-list` |
| `blur` and `backdrop-filter` | Glassmorphism and readability risk | Stylelint function and property bans |
| Hand-written `font-family` stacks | Typography must come from tokens | Stylelint requires `var(--font-family-*)` |
| Glassmorphism, translucent frosted panels | Not in the design language | Review plus the blur and backdrop bans |
| Emoji | Inconsistent rendering and tone | Review; copy rules in `VOICE_GUIDE.md` |
| Inter, system-only stacks, or remote fonts | Brand type is Space Grotesk and JetBrains Mono | Stylelint plus review |
| Font weight 600 or other untokenized weights | Only 400, 500, 700 exist | Token discipline plus review |
| Stacked or hand-written shadows | Elevation stays simple | Review; use one shadow token at most |
| Editing generated `tokens.css` by hand | Drift from the source of truth | Review and CI token drift check |
| Marketing filler and em dashes in copy | Product voice stays plain and specific | Local ESLint plugin `no-ai-slop` |

## 9. Change checklist

1. Edit `tokens/authorcraft.tokens.json`, not `src/styles/tokens.css`.
2. Run `pnpm tokens:build` and commit both the token source and generated CSS.
3. Use CSS variables for every color, type family, type size, weight, line height, spacing
   step, radius, shadow, and motion value that has a token.
4. Check new surfaces against the contrast notes in `docs/ACCESSIBILITY.md`.
5. Update the relevant guide (`docs/UI_COMPONENTS.md`, `docs/UI_WIREFRAMES.md`,
   `docs/ACCESSIBILITY.md`) when a contract changes.
6. Run `pnpm check`. All 63 tests, lint, CSS lint, formatting, typecheck, and build must pass.
