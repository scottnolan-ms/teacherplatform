# Rules for coding agents (Codex, Claude)

This is a React 19 + Vite prototype of the Mathspace teacher experience, running on demo data. Designs come from Figma. The goal is for every page to be built from shared components and design tokens. Copying values out of Figma frames into page CSS is what we are moving away from.

## Before you build anything

1. **Follow `Code: ms-…` signposts.** When a Figma component's description starts with `Code: ms-<name>` (you'll see it under "Component descriptions" in Figma's design context), look that key up in `../mathspace-design-system/components/registry.json` and use the component it names, with the prop mapping it gives. Its `docs` page has a table for recognising the variant from the colour variables in Figma's generated code. If the line says the component is **not built yet**, don't build your own copy: say so and ask. **For now** this app can't import the package (see "Not wired in yet" below), so name the matching registry component and props in your summary and keep using the existing class family on that page. The approach is explained in `../mathspace-design-system/docs/COMPONENT-LOOKUP.md`.
2. **Otherwise look in [`CATALOGUE.md`](CATALOGUE.md).** If a component there does the job, use it. If it nearly does, extend it with a prop rather than making a copy.
3. **Map Figma to code by component name, not by appearance.** When a Figma frame uses an instance of a design-system component (Button, Chip, Tooltip, Toast, Input field, Switch …), use the matching code component from the catalogue. Don't redraw it from the frame's measurements.
4. **If nothing fits, say so in your summary.** Build the new piece as a component in `src/components/` (not inside the page file), and add it to `CATALOGUE.md` in the same change.

## Colours, sizes and fonts

- **No new hard-coded colours.** No `#hex`, `rgb()`, `rgba()`, `hsl()` in `.css`, `.ts` or `.tsx`. `npm run check:colours` fails if any file gains one.
- The design tokens come from the Figma file **DS2 - Mathspace - AI TEST**, built into `../mathspace-design-system` (`--ms-sys-*` for colour roles, `--ms-shape-*` for radius and spacing, `--ms-type-*` for type, `--ms-cmp-*` for component sizes). Names and values are listed in `../mathspace-design-system/docs/TOKENS.md`.
- **Not wired in yet:** this app does not import `tokens.css` yet, pending a deployment decision. Until it does:
  - Reuse a colour variable already defined for that feature (for example `--tp-*`, `--create-*`, `--report-*`), or an existing class.
  - If a new colour is genuinely needed, stop and ask rather than adding a literal. Don't raise the baseline.
- Use component roles, not palette steps: `--ms-sys-primary`, not `--ms-ref-purple-50`. The `--ms-ref-*` palette is for the token layer only.
- Don't add new generic defaults (Tailwind slate `#64748b`, `#e2e8f0`, `#f8fafc`, `#3b82f6` and similar). They aren't Mathspace colours.
- Avoid new inline `style={{…}}` for anything other than truly dynamic values (widths from data, positions).

## When you touch an existing file

- Removing literals is welcome. After you reduce the count, run `npm run check:colours -- --update` to lock in the lower baseline, and commit `scripts/colour-baseline.json` with your change.
- `--update` only ever lowers the baseline. Never edit `scripts/colour-baseline.json` by hand to make the check pass.
- Don't create another `StatusBadge`, `Pill`, `Modal` or `Sheet`. There are already several copies; see the "Duplicates" section of the catalogue.

## Before you finish

```bash
npm test
npm run check:colours
npm run build
```

All three must pass. `npm run build` regenerates the tracked `dist/` folder; mention that in your summary if you commit it.

## Background

`docs/design-system-audit.md` explains the plan: Figma owns token values and component specs, the `mathspace-design-system` package owns the code, and apps consume the package.
