# Teacher Platform: design system audit and proposal

Version 3, 2026-11-30.

## 0. Update (v3): AI TEST is the source of truth

You confirmed that **DS2 – Mathspace – AI TEST** (`ARMOADmr8wpetH4j167lbj`) is the iteration you are migrating to. Its colours, typography and other tokens are the latest. Sections 1 to 3 below describe DS2 2025; where AI TEST differs, this section wins.

AI TEST variables (read 2026-11-30, 802 in total):

| Collection | Vars | Modes | vs DS2 |
| --- | --- | --- | --- |
| Colours 03 – Reference | 321 | – | same |
| Colours 02 – System | 263 | Light, Dark | +49 |
| Shape | 25 | – | same |
| Typography | 72 | Desktop, Mobile | same |
| Component shape | 72 | Default, Small, Large, Tiny | same |
| Math Typography | 13 | Default, Small | same |
| **Foundations** | 21 | Value | new |
| **Layout** | 15 | Mobile, Tablet, Desktop, Wide | new |

The 49 new System colours add:
- `Feedback/{Success,Warning,Error,Info}` with Container and On roles.
- `System/Focus/Focus Ring`, with Destructive, Warning, Success and Inform variants.
- `System/Surface/Surface Inverse`, `System/Scrim`.
- `Text/Text-Dark`, `Text-Subtle`, `Text-Disabled`.
- `Lvl 1–4` roles on Primary and Neutral.

**Foundations** holds border widths, focus ring width and offset, opacity (disabled, hover, pressed, dragged, muted), and motion durations and easings.

**Layout** holds breakpoints, grid columns, margin and gutter, content max widths, navigation rail and top bar, side panel, and workbook chrome.

Effect styles have grown to 35. Pages have been reorganised into Foundations, Brand and assets, Shared components, Teacher, Student and Utilities.

**Consequence:** the Brand Visualiser export in `_Assets/Colours` is DS2 from 2026-10-20 and is now out of date. The token package must be fed from an AI TEST export.

**Component naming in AI TEST.** Much of section 3 is already fixed:
- Sets have descriptions.
- `State` is the single state property name.
- `Varient` → `Variant`, `Outline Varient` → `Outline Variant`.
- Chips now cover 20 colours.

Still open:

| Issue | Where |
| --- | --- |
| Placeholder value | Button and Button-Split-left: `Emphasis=Low-iconMUST` |
| Light/Dark as a variant | Button, Button-Display, Button Icon, Button dual, Inline link and Split halves all have `Mode=Light/Dark`. This doubles each set (109 variants), while System variables already carry Light/Dark modes. |
| `Disabled` in three places | Disabled is still a value of Emphasis, Variant and State on Button |
| Same value, different names | `Inform` (buttons) vs `Information` (Inline link) vs `Info` (Feedback tokens) |
| Unclear Chip values | Chip `Emphasis` has a value called `Variant`, and `Variant` mixes tone names with `Purple - Primary`, `Neutral-Invert` and `Blanka` |
| Code-facing naming | For code, `Variant` reads better as `Tone`, since it holds colour intent. Worth deciding once, for every set. |

The next-steps list in section 5 is unchanged, except that step 2 means "export AI TEST", not DS2.

### Progress

| Step | Status |
| --- | --- |
| 1. Repo hygiene | Done on branch `chore/design-system-baseline`: `.gitignore`, `npm test`, completion-status fix. `dist/` is still tracked until the Vercel setup is confirmed. |
| 2. Export AI TEST variables | Done 2026-11-30. All 802 variables are in `../mathspace-design-system/tokens/figma-variables.json`. A checksum computed inside Figma matches the file (`c6baa266`). |
| 3. Token package | Done. `../mathspace-design-system` is a local git repo, not pushed. It builds `dist/tokens.css` with light/dark, density, type-scale and layout modes, plus a typed JS map and `docs/TOKENS.md`. It has 7 tests and was checked in the browser through `preview.html`. Not done: font loading, effect and text styles, and wiring into this prototype. |
| 4. Agent guardrails | Done 2026-11-30 on the same branch. `AGENTS.md` (rules for Codex), `CATALOGUE.md` (existing reusable components, duplicates to stop copying) and `npm run check:colours`, which fails if any file gains a hard-coded colour. Its baseline is `scripts/colour-baseline.json`: 3,282 literals in 54 files, and `--update` can only lower it. Not wired into `npm run build`, so it doesn't affect Vercel. |
| Wiring tokens in | Not started. Depends on how Vercel builds (see below). |
| 5. Button pilot | Built in the package on 2026-11-30 (not yet used in this app). `dist/button.css` is generated from the variables bound to all 109 Figma Button variants and checked against Figma side by side in `preview-button.html`. React `Button` with Figma-named props, 8 tests, and a Code Connect template that is not published. Tokens were refreshed first: `--ms-sys-focus-ring-inform` is now `--ms-sys-focus-ring-info`. Waiting on the token wiring to replace buttons on a page. |
| 6 onwards | Not started. |

**Vercel caveat for step 4.** If Vercel builds teacherplatform from source, a `file:../mathspace-design-system` dependency will fail there, because the sibling folder isn't in this repo. There are three options:
- (a) Publish the package to its own GitHub repo and depend on it by git URL.
- (b) Copy `tokens.css` into this repo with a sync script.
- (c) Keep deploying the committed `dist/`.

(a) is the cleanest long term.

---

Version 2 below (same day), kept for context. Changes from v1 are listed in section 7.

Scope:
- `teacherplatform`: React 19 + Vite prototype.
- `Mathspace-Brand-Visualiser`: sibling project.
- Figma DS2 (`necw5Yysi70I8c7wbm3bmv`): variables and component names. Read only; nothing in Figma was changed.

## 1. Headline

**The design system already exists in Figma, with a code-ready token export. The prototype just isn't connected to it.**

DS2 has a tiered, Material-3-style variable system:

| Collection | Variables | Modes |
| --- | --- | --- |
| Colours 03 – Reference | 321 | – |
| Colours 02 – System | 214 | Light, Dark |
| Typography | 72 | Desktop, Mobile |
| Shape | 25 | – |
| Component shape | 72 | Default, Small, Large, Tiny |
| Math Typography | 13 | Default, Small |

- **Colours 02 – System** is aliased to Reference and uses Material 3 naming: `Primary / Primary Container / Primary On / Surface Container High / Outline`.
- **Component shape** is per-component spacing and density, for Button, Chips, Input field, Dropdown item, Toggle, Summary Tile and Question Number Pill.

That export is already in the Brand Visualiser:
- Location: `_Assets/Colours/**/*.tokens.json`, in W3C DTCG format with Figma variable IDs.
- Its `scripts/build.mjs` already turns the Reference collection into `src/shared/brand-colours.js`.

So the Figma → JSON → code pipe exists for one collection in one app. It needs extending to all collections and pointing at the prototype.

The export is from 2026-10-20 and is slightly behind live DS2:
- Component shape now has 72 variables, not 68.
- Math Typography is new.

Re-export before building on it.

## 2. Teacher platform: measured state

| Area | Finding |
| --- | --- |
| Size | 107 `.tsx` and 36 `.css` files in `src/`. |
| Colour literals | 3,087 six-digit hex uses, 762 distinct colours. |
| Palette match | 66% of uses (105 distinct colours) match the current DS2 Reference palette. |
| Two purple ramps in use | Code mixes the current ramp (`#6e3ddd` = Purple 50, `#42168a` = Purple 30) with an older ramp (`#7c6ecc`, `#5d51ae`, `#3c2c7f`). `src/assets/Mathspace-colours.json` (Feb 2026) holds that older ramp. It has no importers and should be deleted. |
| Generic defaults | Tailwind-slate values (`#64748b`, `#e2e8f0`, `#f8fafc`, `#3b82f6`) appear in about 50 places. These are not Mathspace colours. |
| Tokens | About 307 `var(--…)` uses, all feature-local (`--tp-*`, `--score-*`, `--chip-*`, `--ar-*` …). None of them come from DS2. |
| Typography | `body` uses `system-ui`. DS2 says Proxima Nova (plain) and Gilroy (display). Only a few rules set Gilroy explicitly. |
| CSS | 2,224 class selectors; 201 are defined in more than one file. `App.css` alone has 417 hex literals and generic `.card`, `.table`, `.modal-*` classes. |
| Inline styles | About 348 `style={{…}}` props. |
| Duplicates | `StatusBadge` ×3 (`pages/TaskReport.tsx`, `pages/ClassDetail.tsx`, `test-controls/ControlConceptPanel.tsx`). Also local `Pill`, `Modal` and `Sheet` components. |
| Primitive layer | None. `src/components/` holds feature components such as `CreateGroupModal` and `TaskDetail/`. |
| Agent rules | No `AGENTS.md` or `CLAUDE.md`. |
| Build | `npm run build` passes. The JS bundle is 1.05 MB (298 kB gzip) and CSS is 490 kB, with a Vite chunk-size warning. |
| Tests | 15 files, 26 tests: 25 pass, 1 fails. `src/dashboard/progressive-class.test.mjs:17` expects `'Completed'` but gets `'Closed'`, probably a label renamed in the uncommitted work. There is no `npm test` script. |
| Git | 66 uncommitted changes (50 in `src/`). There is no `.gitignore`, so the repo tracks 5,921 `node_modules` files, 511 `dist` files and 86 `.DS_Store` files. Remote: `github.com/scottnolan-ms/teacherplatform`. |

## 3. DS2 Figma: naming and binding findings

The component sets are well developed. For example, Button has 109 variants and Chips has 194.

Naming issues worth fixing before Code Connect:

| Issue | Where |
| --- | --- |
| Default property names | `Property 1` on Tool tip and Banner message – Toast |
| Typos | `Varient` (Chips Emphasis), `Lavendar` (Container Tab Colour), `Curser caret` (Input field), `Texbook selection` (set name), `Outline Varient` (System variable), `Input field/Copy Padding Vert - rename` (Component shape variable) |
| Placeholder in value | Button Emphasis `Low-iconMUST` |
| Same idea, different names | State property is `Interaction state` (Button), `Interaction` (Chips, Container Tab), `State` (Input field) and `Status` (Switch) |
| Inconsistent booleans | Booleans are `False/True` (Chips) but `false/True` (Switch) |
| Overloaded `Disabled` | `Disabled` appears as an Emphasis value, a Variant value and an Interaction state value on Button |
| Light/Dark as a variant | Button has `Mode=Light/Dark`. Colours 02 – System already has Light/Dark modes, so this variant doubles the set. Code would take this from the theme, not a prop. |
| Inconsistent set names | Prefixes such as `Ω Drop down…`, `Sum-…` and `Banner message - …`, plus spacing in names such as `Chip -Icon-Size` and `Avatar Emoji ` (trailing space) |
| Missing descriptions | Every set checked has an empty description |

Variable binding coverage on sampled sets: Button 476 of 912 solid fills are bound to variables (52%), Chips 50%, Toast 26%, Switch 95%. Unbound fills are hard-coded colours. They will not follow theme changes, and they are what Codex copies as hex.

Recommended convention, applied in AI TEST first and then DS2 only on your approval:
- **Variant property names:** one vocabulary everywhere, `Emphasis`, `Tone`, `State`, `Size`, `Selected`. Values are Title Case and `True/False`.
- **Retire `Mode` variants:** handle Light/Dark through the System variable modes instead.
- **Set names:** match the code component, for example `Button`, `Chip`, `Tab`, `Tooltip`, `Toast`, `TextField`, `Switch`, `SummaryTile`. Group with slashes only where Figma's asset panel benefits.
- **Descriptions:** a one-line description on every set, plus the code import path once mapped.

## 4. Recommended architecture

```
Figma DS2 variables  ──export (DTCG JSON)──▶  mathspace-design-system/tokens/*.tokens.json
Figma DS2 components ──Code Connect────────▶  mathspace-design-system/react/*.tsx
                                                   │ build: tokens.css, tokens.ts
                     ┌─────────────────────────────┴───────────────┐
              teacherplatform (file: dep)            Mathspace-Brand-Visualiser (file: dep)
```

**Why a separate package, and not the Brand Visualiser itself.** The Visualiser bundles about 10 MB of Milo, font and Rive assets and is an exploration tool. The prototype should not build against that.

The Visualiser's `src/shared/` (themes, renderer, avatar element, brand colours) and its `_Assets/Colours` exports move into the package. The Visualiser then consumes the package like the prototype does. It stays the place to explore brand ideas. Decisions graduate into Figma variables, then into the package.

So everything does "talk to each other", in one direction per concern:
- Figma owns tokens and component specs.
- The package owns code.
- Both apps consume the package.

**Token output.** Generate CSS custom properties that keep Figma's tiers:

```css
--ref-purple-50: #6E3DDD;                          /* Colours 03 – Reference */
--sys-primary: var(--ref-purple-50);               /* Colours 02 – System, light */
[data-theme="dark"] { --sys-primary: …; }
--shape-corner-small: 8px;
--cmp-button-pad-horiz: 16px;                      /* Component shape, default density */
[data-density="small"] { --cmp-button-pad-horiz: 12px; }
```

Use [Style Dictionary](https://styledictionary.com/) (it reads DTCG natively) or extend the existing `build.mjs`. Components use `--sys-*` and `--cmp-*` only; `--ref-*` is for the token layer.

**First primitives,** with names matched to DS2 sets:
- Button
- Chip
- Tab (Container Tab)
- Tooltip
- Toast (Banner message – Toast)
- TextField (Input field)
- Switch
- Dropdown
- SummaryTile
- StatusBadge (replaces the 3 copies)
- MasteryChip (skill mastery)
- SubtopicMastery (kept separate from MasteryChip)
- Modal/Sheet
- Avatar (wraps `<mathspace-avatar>`)

**Making Codex reuse them:**
- An `AGENTS.md` in the prototype that requires checking `CATALOGUE.md` first and bans raw hex outside the token file.
- A `check:tokens` script that fails on new hex literals. It allows existing ones via a shrinking baseline file, so the count can only go down.
- Code Connect mappings, so Figma Dev Mode shows the matching code component and import for any DS2 instance Codex reads.

## 5. Recommended next steps

Each step is a small, reviewable change.

1. **Repo hygiene (prototype).**
   - Commit the current work, after fixing or updating the one failing test.
   - Add `.gitignore` for `node_modules`, `dist` and `.DS_Store`, and untrack those files.
   - Add `npm test`.
   - Without this, every later diff is buried in noise.
2. **Re-export DS2 variables** (you, in Figma: Variables → Export, all collections), or I script the export read-only through the Figma API. Store the result in the new package's `tokens/` folder.
3. **Create `mathspace-design-system`** as a sibling folder:
   - Token build producing `tokens.css` and `tokens.ts`, light/dark and density.
   - Proxima Nova and Gilroy font loading.
   - The prototype depends on it via `file:../mathspace-design-system`.
4. **Agent guardrails:** `AGENTS.md`, `CATALOGUE.md` and the `check:tokens` baseline.
5. **Pilot one primitive end to end: Button.**
   - React component on `--sys-*` / `--cmp-*` tokens, props mirroring the (renamed) Figma variants.
   - A Code Connect file.
   - Replace Button usage on one page.
   - Screenshot before and after.
   - This proves the loop before scaling.
6. **Figma naming pass in AI TEST.** Fix the section 3 list as a rename table for your approval. Raise binding coverage on Button, Chips and Toast. Apply to DS2 only when you say so.
7. **Roll out the remaining primitives** in order of duplication (StatusBadge, Modal/Sheet, Chip, Tab, Tooltip, Toast). Replace page by page, and track the hex count falling.
8. **Move the Brand Visualiser** onto the package (`src/shared` and `_Assets/Colours`).

## 6. Decisions needed from you

1. **Repo hygiene in step 1:** OK to add `.gitignore`, untrack `node_modules` and `dist`, and commit the current work? It is not destructive locally, but it changes what's in the GitHub repo. Also, is Vercel deploying from the tracked `dist/`?
2. **Package location:** new sibling folder `mathspace-design-system`, as recommended, or a folder inside the Brand Visualiser repo?
3. **Failing test:** is `Closed` the intended label, so the test should be updated?
4. **Dark mode and density:** carry them through to code now, or Light/Default only for the prototype?

## 7. Corrections to v1

- v1 said `#6e3ddd` was "off-palette" and asked whether it was intended. It is **Purple 50** in the current DS2 palette. v1 compared against the stale `Mathspace-colours.json`, so the palette match was 66%, not 55%.
- v1 proposed building a semantic token layer from scratch. **It already exists in Figma**: Colours 02 – System, with Light and Dark modes.
- Component count was about 115 in v1. It is 107 `.tsx` files.
- Uncommitted changes were "about 35" in v1. There are 66.
- v1 did not run the build or the tests. Build passes; tests are 25 of 26.
- v1 missed the lack of `.gitignore` (tracked `node_modules`), the font mismatch, the Figma naming and binding findings, and the existing DTCG export pipe in the Brand Visualiser.

Side effect of this review: running `npm run build` regenerated the tracked `dist/` folder. `dist/` already had uncommitted changes, and git can restore it.
