# Court V3.2 Panel and Submission Implementation Plan

> Implement in the existing worktree, preserve pending changes, and verify before delivery. Animation art and durations are explicitly deferred by the user.

**Goal:** Use the original action-panel framing for header/body/footer and close the editor before presentation, preserving real submission, drafts and evidence.

**Architecture:** ActionComposer becomes a scoped native dialog/editor. A CourtView-owned submission hook buffers fast responses until the editor's real exit completion. Existing API, request guard, game engine, FX queue/styles/timings remain intact. Evidence reading has its own view lifetime.

**Tech Stack:** Existing React/Next/TypeScript/CSS Modules, native dialog, existing Archive icons/font, Node test and Playwright.

**Spec:** V3.2 report and screenshot audit in outputs/courtroom-fx-review-v32; user on 2026-12-07 explicitly defers effect art and duration work.

## Constraints and visual decisions

- Keep the current court-prototype-integration worktree and all previous uncommitted work; no destructive Git operations or remote push.
- Original 1448×1086 panel and proportional corner slices; no generated assets or new fonts.
- Palette: frame green #283332, paper #dfd1b6, ink #39352d, brass #b99a60, cream #e6ddc9.
- Title: existing Archive display serif, 30–34px desktop; text/input: existing reading serif 18–21px. All content shares the same left edge.
- Header uses upper green band; footer uses lower green band. Only central paper scrolls. Compact attachment and optional investigation controls.
- Do not edit CourtFX.tsx, court-fx.ts, court-fx.module.css or court-stage.module.css for animation redesign or timing.
- Responses, source modes, claim changes and game commits remain based on real interface receipts. No simulated production results.

## Review focus

- API returns before exit, after exit, or fails: no FX inside dialog, no lost/replaced draft, same action ID on retry.
- Cancel/return/pause/closing/unmount while pending: no stale commit or delayed editor reopening.
- Escape, keyboard focus, native IME, long target/input, mobile portrait/low landscape: content and primary action remain accessible.
- Selection/cancel/confirmation/investigation retains the original action, target, text and attachment.
- Reading evidence after short FX ends does not suppress opponent speech or cancel the remaining event queue.

## Task 1 — Submission ownership and exit gate

Files: new features/ui-skeleton/use-court-submission.ts; ActionComposer.tsx; CourtView.tsx; state.ts; use-session.ts.

- [x] Add browser assertions that FX only appear after the dialog is gone, including fast and delayed receipts, retry and cancellation.
- [x] Keep request ownership in CourtView; snapshot/guard one action, wait for actual exit completion, buffer early replies, restore failed drafts.
- [x] Add a compose-exited event that closes the view without cancelling the valid parent-owned request.
- [x] Clear pending callbacks on session change, pause, close and unmount. Reduced/zero-motion exit completes safely.

## Task 2 — Scoped framed editor

Files: ActionComposer.tsx and court-action.module.css only for editor visuals.

- [x] Header and close in top green band; compact paper content; clear input and focus; no repeated evidence explanation.
- [x] Footer primary submit and return in lower green band; secondary save-and-hall option remains accessible.
- [x] Preserve proportional outer ornaments with a separate sliced frame, body flow and styled scrollbar.
- [x] Verify short desktop defaults have no real overflow, while long/expanded/mobile content can scroll.

## Task 3 — Evidence reading and regression

Files: CourtView.tsx, new tests/browser/court-panel-v32-check.mjs; update existing browser selectors only where the UI flow intentionally changes.

- [x] Keep the submitted evidence snapshot visible until explicit close, next action/round or navigation; keep opponent dialogue independent.
- [x] Run Node tests, TypeScript/build, formal integration, pre-court/hall regression and the new editor checks.
- [x] Capture before/after and responsive/error/waiting states, verify unchanged FX/asset hashes, document actual branch and limitations.

## Verification evidence

- pnpm test: 83 passed; pnpm exec tsc --noEmit and production build passed.
- 73 browser checks passed across new panel/keyboard tests and existing integration, selection, flow, pre-court and hall suites.
- FX code/CSS, stage animation CSS and original panel PNG hashes are unchanged.
- Screenshots, commands, scope and remaining manual verification: docs/court-panel-v32-implementation-report.md.
