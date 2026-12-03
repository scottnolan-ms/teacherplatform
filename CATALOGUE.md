# Component catalogue

Check this before building UI (see `AGENTS.md`). "Files" counts how many files import the component today.

**Status**
- **Shared:** use it as is, and extend it with props where needed.
- **Move:** good to reuse, but it lives in a feature folder. Import it from where it is. It will move to `src/components/` or the design-system package later.
- **Replace:** several copies exist. Don't add another one. A single version is planned in `mathspace-design-system`.

The Figma column names the matching component set in **DS2 - Mathspace - AI TEST**. `?` means the match isn't confirmed yet; `–` means there is no Figma component. A key such as `ms-button` means the component is in the shared package: its Figma description starts with `Code: ms-button`, and `../mathspace-design-system/components/registry.json` has the import and prop mapping.

## Layout and navigation

| Component | Where | Files | Figma | Status | Use for |
| --- | --- | --- | --- | --- | --- |
| `PortalNavigation` | `src/components/PortalNavigation.tsx` | 2 | ? | Shared | The left app navigation, collapsed or open. |
| Section tabs (CSS) | `src/components/section-tabs.css` | – | Container Tab | Shared | Tab rows under a page or sheet title. Styles the existing tab markup; there is no `Tabs` component yet. |
| `ReportSheet` | `src/test-controls/ReportSheet.tsx` | 6 | ? | Move | Side sheet for report detail. |
| `ReportHeader` | `src/test-controls/ReportHeader.tsx` | 3 | – | Move | Report title row with actions. |
| `Modal` | `src/test-controls/AdaptiveResults.tsx` | 1 (+ 1 in `ReadinessDetails`) | ? | Move | Titled dialog with a close button. Use this rather than writing a new modal. |

## Feedback and overlays

| Component | Where | Files | Figma | Status | Use for |
| --- | --- | --- | --- | --- | --- |
| `Message` | `src/test-controls/Message.tsx` | 2 | ? | Move | Inline info, warning, error or success message (`tone` prop). |
| `SuccessToast` | `src/components/SuccessToast.tsx` | 3 | Banner message – Toast | Shared | Timed confirmation after an action, with an optional action button. |
| `Tooltip` | `src/components/Tooltip.tsx` | 3 | Tool tip | Shared | Simple hover tooltip around a child. |
| `AnchoredTooltip` | `src/test-controls/AnchoredTooltip.tsx` | 6 | Tool tip | Move | Tooltip positioned against an anchor element, keeping to the viewport. Prefer this for new work. |
| `DetailPopover` | `src/test-controls/DetailPopover.tsx` | 1 | – | Move | Hover, focus or tap popover that keeps its action reachable. |

## Buttons and menus

| Component | Where | Files | Figma | Status | Use for |
| --- | --- | --- | --- | --- | --- |
| `ReportIconButton` | `src/test-controls/ReportIconButton.tsx` | 4 | ? | Move | Icon-only button with an accessible label. |
| `StudentRowMenu` | `src/test-controls/StudentRowMenu.tsx` | 3 | – | Move | "More" menu on a student row. |
| `StudentActionsMenu` | `src/test-controls/StudentActionsMenu.tsx` | 2 | – | Move | Bulk actions for selected students. |
| Buttons (CSS only) | many | – | Button (`ms-button`) | Replace | `Button` (`ms-button`) is built in `mathspace-design-system` but this app can't import it until the package is wired in. Until then there is no `Button` component here. At least ten class families do the same job: `btn`, `btn-report`, `dashboard-btn`, `dash-primary`, `tp-primary`/`tp-outline`, `tc-primary`/`tc-text`, `tc-create-*`, `pp-primary`, `rc-primary`. Until the shared `Button` arrives, reuse the class family already used on the page you're editing; don't start a new one. |

## Students and tables

| Component | Where | Files | Figma | Status | Use for |
| --- | --- | --- | --- | --- | --- |
| `StudentColumnSort` | `src/components/StudentColumnSort.tsx` | 17 | ? | Shared | Sortable student name column header. |
| `sortStudentsByName`, `studentSortDirection` | `src/components/student-name-sort.ts` | 9 | – | Shared | Sorting logic that goes with `StudentColumnSort`. |
| `TableSelectAll` | `src/components/TableSelectAll.tsx` | 9 | ? | Shared | Select-all checkbox in a table header, with an indeterminate state. |
| `DisplayAvatar`, `DisplayName`, `DisplayRow` | `src/test-controls/TableDisplay.tsx` | 16, 10, 5 | ? | Move | Student avatar and name that follow the table display settings (name format, avatars on or off). Use these in tables rather than `StudentAvatar` directly. |
| `StudentAvatar` | `src/test-controls/StudentAvatar.tsx` | 10 | ? | Move | Raw avatar (image or initials). |
| `StudentDetailModal` | `src/components/StudentDetailModal.tsx` | 1 | – | Shared | Student detail in a modal, expandable to the full page. |

## Mastery, readiness and progress

| Component | Where | Files | Figma | Status | Use for |
| --- | --- | --- | --- | --- | --- |
| `SkillBadge` | `src/test-controls/SkillsMatrix.tsx` | 3 | Mastery chips | Move | Skill mastery level 0–5 as a badge image. |
| `AverageMastery` | `src/textbook/EvidenceUI.tsx` | 5 | Mastery chips | Move | Average mastery across students or skills. |
| `SubtopicFlag` | `src/textbook/EvidenceUI.tsx` | 4 | – | Move | Flag marking a subtopic that needs attention. |
| `SubtopicMastery` | `src/textbook/SubtopicMastery.tsx` | 1 | ? | Move | Subtopic mastery table. Keep it separate from skill mastery chips. |
| `ReadinessChip` | `src/textbook/ReadinessPanel.tsx`, `src/components/TaskDetail/ReadinessDetails.tsx` | 3 | – | Replace | Topic readiness chip. Two versions exist. |
| `ReadinessDistribution` | `src/components/TaskDetail/ReadinessDistribution.tsx` | 1 | – | Shared | Proportional class readiness bar with icons and student counts. |
| `ReportSummaryMetrics` | `src/components/ReportSummaryMetrics.tsx` | 2 | – | Shared | Progress, participation, time and result tiles for task report summaries. |
| `DifficultyChip` | `src/components/DifficultyChip.tsx` | 3 | Chips | Shared | Question or task difficulty level. |
| `TaskParticipationBar` | `src/components/TaskParticipationBar.tsx` | 2 | Chip-Task-Completion-Distribution | Shared | Completion and participation distribution for featured tasks and class task tables. |
| `ProgressDisplay` | `src/test-controls/ProgressDisplay.tsx` | 5 | – | Move | Progress bar or count for task completion. |

## Icons

| Component | Where | Files | Status | Use for |
| --- | --- | --- | --- | --- |
| `Icon` | `src/dashboard/Dashboard.tsx` | 11 | Move | Mask-image icon from `/assets/dashboard/`. Use this for new icons rather than another `<i style={{maskImage}}>`. |

## Duplicates to stop copying

| What | Copies | Plan |
| --- | --- | --- |
| `StatusBadge` | `src/pages/TaskReport.tsx`, `src/pages/ClassDetail.tsx`, `src/test-controls/ControlConceptPanel.tsx` | One `StatusBadge` in the design-system package. Until then, import the `TaskReport.tsx` one, which is exported. |
| `Pill` | `src/pages/TodayDashboard.tsx` (local) | Becomes `Chip`. |
| `Sheet` | `src/test-controls/DesignOptions.tsx` (local), `ReportSheet` | One `Sheet`. Use `ReportSheet` meanwhile. |
| Button styles | ten class families (see above) | First shared component: `Button`, mirroring the Figma Button set (Emphasis: High, Medium, Outline, Low). |
| Tooltip | `Tooltip`, `AnchoredTooltip` | Keep `AnchoredTooltip`'s positioning in the shared version. |

## Keeping this file current

Add a row when you create a reusable component. Update the status when something moves. Remove the row when a component is deleted.
