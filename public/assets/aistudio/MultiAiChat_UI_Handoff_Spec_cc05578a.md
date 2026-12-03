# MultiAiChat@LongLou — UI Redesign Handoff Specification

**Document type:** UI/UX handoff + implementation contract  
**Project:** `IamLongLou/AI-Software-Factory`  
**Target application:** `projects/multi-ai-chat-desktop`  
**Primary goal:** Redesign the desktop workspace layout and visual presentation without changing backend behavior, provider automation, workflow semantics, or existing user capabilities.

---

## 0. Instructions to the receiving AI (READ FIRST)

You are working on the existing MultiAiChat@LongLou application. This is not a greenfield redesign.

Your task is to improve the UI and reorganize the **frontend workspace layout** into an IDE-style workbench. Preserve the application's existing features, controls, state, callbacks, events, and behavior.

Before editing any code:

1. Inspect the actual current branch and working tree. Do not assume the checked-out source exactly matches the public `main` branch or the supplied screenshot.
2. Read the UI components and styles listed in Section 8.
3. Map every existing visible control and capability to its destination in the proposed layout.
4. Return a UI inventory and component-to-region mapping, plus a list of files you intend to change.
5. Identify discrepancies between the screenshot and the checked-out source. Do not silently resolve them by deleting, inventing, or replacing functionality.
6. Do not start implementation until this audit and mapping are complete.

If an existing feature is unclear, preserve it and report the uncertainty. Never infer that a control is obsolete merely because it looks unusual or inconvenient.

## 1. Product intent

MultiAiChat@LongLou is intended to evolve from a multi-provider AI chat desktop application into the central Workbench / control surface for AI Software Factory.

The long-term Factory direction spans five stages:

- **T1 — Idea & Research:** idea intake, research contracts, NotebookLM/SRC evidence, source register, claim-evidence mapping.
- **T2 — AI Advisory Council:** multi-AI conversations, roles, debate, review, evidence-based synthesis.
- **T3 — Builder:** Google AI Studio Build or suitable tools, prototypes, scaffolds and artifact handoff.
- **T4 — Engineering Enablement:** project/source viewer, GitHub linkage, IDE/Agent connector, workspace and execution gateway.
- **T5 — SDLC / Agent Organization:** task dependencies, agent execution, checkpoints, QA, rework, delivery and human approval.

The Workbench is the shared desktop control surface across these stages. The stages are **not** the same thing as the six current chat workflow presets.

Architectural boundaries to respect:

- GitHub is the system of record for approved briefs/decisions, source, branches, commits, PRs, task references and evidence.
- Workbench manages sessions, orchestration state, context packs and artifact references.
- AI Web providers are advisors/reviewers; IDE Agents are execution workers when an approved connector and execution boundary exist.
- Project Viewer is for reading/observing/reviewing source; it is not a replacement IDE.
- Future connectors and execution services are not to be represented as already implemented.

## 2. Non-negotiable scope boundaries

### Allowed

- Reorganize the React **presentation/layout hierarchy** where necessary.
- Change CSS, design tokens, typography, colors, spacing, borders, radii, elevation, hover/focus/active/disabled states.
- Introduce or refine presentational wrappers for the four-edge workbench shell, rails, dock panels, split panes and bottom tool window.
- Relocate existing controls into more logical regions, provided their behavior and access are preserved.
- Add visual affordances for collapse/expand/dock states when they are implemented only in the frontend and do not change business logic.
- Improve responsive behavior and keyboard accessibility.

### Forbidden

- Do not modify Rust/Tauri backend commands, provider adapters, provider authentication, injected scripts, bridge protocol, workflow engine, graph definitions, persistence semantics, snapshot/replay formats, or data contracts.
- Do not change workflow order, AI role assignment semantics, provider selection semantics, preflight rules, timeout/retry rules, or checkpoint behavior.
- Do not remove, replace, rename semantically, or disable any existing feature or control.
- Do not replace a real control with a mockup or dummy button.
- Do not add fake future modules, fake provider connections, fake task status, or fake agent activity.
- Do not do unrelated refactoring or dependency migration.
- Do not overwrite the user's current work or make broad changes without a component-level change plan.

**Important nuance:** This task is not restricted to CSS-only edits. A new IDE-style shell may require moving or wrapping existing React presentation components. However, their existing props, state ownership, callbacks, event handlers and behavior must remain intact. No backend or workflow change is authorized.

## 3. Baseline: existing UI features that must be preserved

The screenshot supplied with this specification is the visual baseline of the current running UI. The following inventory is based on the screenshot and inspection of the repository's React UI source. If screenshot and checked-out source differ, record the mismatch rather than silently dropping a feature.

### 3.1 Application header / top toolbar

Existing capabilities:

- Application mark and `MultiAiChat@LongLou` identity.
- Current conversation/session title in the subtitle.
- Global search control.
- `Ctrl + K` shortcut for global search.
- Provider/workflow readiness control (`Ready` / `Cần kết nối` and readiness check action).
- Replay toggle/action.
- Conversation Markdown export.
- Settings entry point.

### 3.2 Activity rail / navigation

Current UI includes icon entries for:

- Sessions / work area.
- Search.
- AI Focus.
- AI/provider management.
- Replay.
- Settings.
- Export conversation (lower rail action).

Audit the actual callbacks before moving these controls. Some rail items may currently be placeholders or route to the same Settings modal. Preserve the underlying capability, but do not reproduce duplicate or misleading navigation. Report controls without a distinct action as an implementation discrepancy.

### 3.3 Session Manager / conversation history

Existing capabilities:

- Create new conversation.
- List saved conversation sessions.
- Identify the active session.
- Select a session to continue it.
- Rename a session.
- Delete a session with confirmation.
- Collapse/expand the session sidebar.
- Switch session through a session-switcher dialog.
- Keep current session context visible.

### 3.4 Workflow Control Shelf

Keep all six existing presets visible and selectable:

1. **Free / Hỏi nhanh** — selected providers respond in parallel.
2. **Debate / Tranh luận** — Pro → Con → Judge → Synthesis.
3. **Consult / Tư vấn** — two independent initial responses, then Review → Final synthesis.
4. **Coding / Lập trình** — eight core sequential planning/review/coding/testing steps.
5. **Roundtable / Bàn tròn** — five rounds, each selected AI receives a turn.
6. **Brainstorm / Lên ý tưởng** — twelve rounds across five phases; every selected AI contributes in every round.

For the selected preset preserve:

- Name and description.
- Selected state.
- Provider/participant count and readiness information.
- Turn/round/phase information where provided.
- Estimated duration and RAM/resource hint.
- Current workflow status.
- Readiness/preflight action and result.
- Checkpoint confirmation UI when a checkpoint is pending.
- Step-timeout state and recovery dialog.

Do not confuse the six presets with the five AI Software Factory stages.

### 3.5 Provider participation and configuration

Keep these concepts distinct in the UI:

- **Enabled Providers:** provider services enabled in application settings.
- **Standby Provider:** the configured inactive/fallback provider.
- **Workflow Targets:** providers selected to participate in the next workflow run.
- **Focus Provider:** provider whose page is currently shown in the WebView area.
- **Workflow Roles:** role-to-provider assignments such as Pro, Con, Judge, Planner, Reviewer, Coder and Tester.

Existing capabilities:

- Provider target chips with ready/not-ready state and selected/unselected state.
- Enable/disable individual provider services.
- Select standby provider.
- Display active and standby providers.
- Configure workflow role assignments in Settings.
- Preflight checks for unavailable providers and invalid role aliasing.
- Open/login to unavailable providers or open Settings/change workflow as recovery actions.
- Current catalog includes Meta AI, ChatGPT, Claude, Gemini, Grok, DeepSeek, Qwen, Microsoft Copilot, Kimi, Perplexity, Google AI Studio and NotebookLM. Actual default/enabled/standby state must come from settings; do not hardcode the screenshot's four visible providers as the whole catalog.

### 3.6 AI Focus / WebView workspace

Keep the provider focus area as a major central workspace. Preserve:

- Provider selector / provider identity.
- Real provider page (native WebView) presentation.
- Text View presentation.
- Switch between Real Page and Text View.
- Expand/collapse the focus stage where available.
- Open provider WebView.
- Login action when logged out/blocked.
- Open in external browser when offered for a provider challenge/block.
- More-actions menu.
- Reload provider page.
- Report broken provider/adapter and show report preview before opening GitHub issue.
- Retry after provider operation fails.
- Provider-specific login guidance.
- Adapter-broken warning.
- Bridge-degraded warning/reload guidance.
- Blocked/challenge warning.
- Loading/creating/opening state.
- Native WebView hidden/centered state information where applicable.
- Provider status strip/cards.
- Reconnect action when a provider becomes stuck.
- Click a provider card/chip to focus that provider and locate its messages in the transcript.

Do not treat native provider WebViews as ordinary HTML iframes. The host must continue to manage their native bounds correctly. Resizing/reflowing the UI must not cover, detach, or misalign native WebViews.

### 3.7 Conversation / transcript workspace

Preserve:

- Conversation heading and current session identity.
- Current workflow/preset badge.
- Workflow status.
- Author/provider filter: All, User, or a specific provider.
- User messages.
- Provider messages and provider identity/avatar.
- Streaming/thinking/completed states.
- Markdown rendering.
- Transcript scrolling and follow-latest behavior.
- Notices for share/export/adapter events.
- Session checkpoint interruption notice and replay/dismiss actions.
- Replay drawer/panel within conversation context.

### 3.8 Message composer

Preserve:

- Multi-line text entry.
- Enter to send; Shift+Enter for newline (respect IME composition).
- Insert supported text files.
- Multiple file selection.
- Drag-and-drop supported files.
- Attachment chips showing filename and file size.
- Reading/loading and error state for attachments.
- Remove an attachment.
- Send action.
- Stop/cancel action while a workflow is running.
- Disabled/blocked/preparing/sending states and their explanatory placeholder/feedback.

Do not describe this as arbitrary binary-file upload. Current behavior reads supported text files into the prompt.

### 3.9 Replay / snapshots

Preserve:

- Replay last in-memory run when available.
- List stored snapshots.
- Refresh stored snapshot list.
- Replay a selected stored snapshot.
- Delete a stored snapshot.
- Durable snapshot opt-in and privacy/redaction options in Settings.
- Replay blocking/recovery states, including missing original question, graph-version mismatch and provider preflight failures.
- Retry login or open Settings when needed.
- Snapshot completion and result notifications.

### 3.10 Process Trace / workflow activity

Preserve:

- Current workflow status.
- Steps/roles/provider rows.
- Pending, active and done status indicators.
- Provider identity.
- Step label and brief detail/preview.
- Open full step content in a detail dialog when available.

Process Trace should be moved from the provider-focus column into a collapsible Bottom Tool Window, or be accessible there without losing the compact in-context status indicator.

### 3.11 Developer diagnostics currently visible in development

The supplied screenshot shows a developer echo/test panel in the conversation area, including controls such as:

- Open ChatGPT WebView.
- Ping (title).
- Bulk echo payload tests (16 KB / 192 KB).
- Callback payload tests (16 KB / 192 KB).

Keep these development/testing capabilities available in development builds, but relocate them to a Developer/Diagnostics bottom tool window. Do not display them as ordinary conversation content. Do not silently remove them.

### 3.12 Settings and secondary dialogs

Preserve all existing Settings sections and their controls:

- General: interface language, response language, theme, font size.
- Workflow role assignments.
- Privacy/history: durable snapshots and snapshot redaction tier.
- Update checking and release link/status.
- Advanced adapter base URL setting.
- Provider access summary (read/write/cannot-access details).
- Diagnostics: provider filter, event log, copy log and export debug bundle.
- Technical details and application information.
- Save, Cancel and close behavior.

Preserve secondary dialogs/notices:

- Global Search dialog.
- Session Switcher.
- Provider Preflight dialog.
- Step Timeout dialog (Retry / Skip / Cancel).
- Checkpoint card (edit draft, skip, confirm; native provider edit where available).
- Session Checkpoint Notice (replay/dismiss).
- Report Preview dialog (inspect report, cancel, open GitHub issue when allowed).
- Adapter/share success and error notices.

---

## 4. Target layout: Four-Edge IDE Workbench

### 4.1 Core principle

Use an IDE-style four-edge shell inspired by IntelliJ IDEA Tool Windows and VS Code Workbench:

- Top application toolbar.
- Left Activity Rail + collapsible Left Dock.
- Right Tool Window Rail + contextual Right Inspector/Dock.
- Bottom Tool Window + thin Status Bar.

The center must remain the primary workspace. Its two dominant panes are:

1. **AI WebView / AI Focus**.
2. **AI Chat / Conversation**.

Both should be visible side-by-side by default and occupy the overwhelming majority of the usable window area. Start near a 50/50 split, with a draggable divider and sensible minimum widths. The user may resize, swap or temporarily maximize/restore a pane if the current app already supports it; preserve those capabilities.

### 4.2 Layout regions

#### TOP BAR — fixed and compact

Keep:
- App mark/name/current session identity.
- Global search and Ctrl+K.
- Readiness/status control.
- Replay.
- Export.
- Settings.

Future reserved possibility: Project/Workspace selector and current stage context. Do not invent it as a working feature now.

#### LEFT RAIL — narrow, attached to the left edge

Keep current navigation/access points for sessions, search and existing app areas. Use icon-only rail when collapsed. Each icon must have a clear tooltip and a real action. Do not keep duplicate icons that all open the same dialog unless their distinction is made clear and justified.

#### LEFT DOCK — opens inward from the left rail

Current panel: Session Manager with all session features listed in Section 3.3.

Future panel slots (not yet implemented):
- Project Explorer.
- Research / SRC Evidence.
- Builder Artifacts.

Use one dock host with switchable tools, rather than permanently adding multiple sidebars.

#### CENTER TOP — compact Workflow Control Shelf

Keep the six preset controls accessible without scrolling on normal desktop widths. Avoid six oversized cards with tiny descriptions. Use compact selectable preset tiles/tabs with clear selected state. Display selected preset details, estimate, resource hint, current participants and readiness in an adjacent compact information row or contextual panel.

Keep targets/participants and role assignment accessible, but distinguish them from enabled/standby/focus provider state. Do not hide essential readiness or participant selection behind multiple nested menus.

#### CENTER LEFT — AI WebView / AI Focus

Give this pane a large, flexible share of the center. Keep provider selector/chips and status accessible without consuming excessive vertical space. The actual native provider page is the main content. Keep Text View and Real Page controls and all provider actions.

Provider connection/status cards may be displayed as a compact strip at the bottom or in the Right Inspector, but must remain discoverable and actionable.

#### CENTER RIGHT — AI Chat / Conversation

Give this pane a large, flexible share of the center. Keep transcript scrollable and composer anchored at the bottom. Keep conversation toolbar, author/provider filter, replay access, notices, attachments, send and stop actions.

#### RIGHT RAIL + RIGHT INSPECTOR — contextual tools

The right rail stays narrow when collapsed. Open panels inward only when needed.

Current functionality that can be organized here:
- Provider catalog settings (enabled/disabled and standby).
- Workflow participants/targets.
- Workflow role assignment summary.
- Provider state/details and access information.

These are organizational destinations for existing settings/controls, not new backend capabilities. Do not duplicate the same setting in several places.

Future reserved slots (not implemented):
- Project Context / Context Pack.
- Evidence / Artifact Inspector.
- GitHub repository, branch, source and diff viewer.
- Task / Agent Inspector.
- QA findings and quality gates.

#### BOTTOM TOOL WINDOW + STATUS BAR

Bottom Tool Window is collapsed by default to preserve central height. Open it when needed.

Current tools:
- Process Trace.
- Diagnostics / Event Log access.
- Developer Echo panel in development builds.

Future reserved tools (not implemented):
- Build output.
- Test results.
- Agent activity and execution logs.
- QA findings.
- Delivery status.

Keep a thin status bar at the bottom for application readiness, provider count and current session. Do not make the status bar a large panel.

### 4.3 Suggested default desktop proportions

These are design targets, not hard-coded absolute requirements:

- Top bar: approximately 44–50 px.
- Left rail: approximately 38–44 px.
- Right rail: approximately 38–44 px.
- Bottom status bar: approximately 24–30 px.
- Left dock: approximately 200–260 px when expanded; compact icon rail when collapsed.
- Right dock: approximately 260–320 px when expanded; collapsed by default.
- Central AI WebView / AI Chat: start near 50/50; both remain resizable.
- Bottom tool window: collapsed by default; opens only on demand.

Do not force these exact dimensions if the actual window size or native WebView constraints require adjustments.

---

## 5. Visual design direction

Create a polished, professional desktop IDE aesthetic. Do not copy IntelliJ or VS Code literally.

Preferred direction:

- Neutral graphite dark theme with restrained blue accent.
- Multiple subtle surface levels rather than large areas of saturated navy or neon blue.
- Clear hierarchy between app toolbar, dock panels, workflow selector, central panes and status areas.
- Consistent typography with readable body text; avoid tiny captions.
- 4 px-based spacing scale (4, 8, 12, 16, 20, 24, 32 px).
- Mostly 1 px subtle borders; no border around every nested item.
- Consistent button/input heights and alignment.
- Clear primary, secondary, subtle, danger, disabled, hover, active, selected and keyboard-focus states.
- Moderate corner radii (roughly 6–8 px for panels/controls).
- Avoid neon outlines, excessive gradients, stacked nested cards, cramped toolbars and large decorative empty space.

The WebView and Chat must visually dominate. Rails and inspectors are supporting tools, not the main content.

---

## 6. Factory expansion rules

The shell should be future-ready, but the current UI must not show fake features.

| Factory stage | Future workspace/tools | Current status rule |
|---|---|---|
| T1 Research | Idea/Research intake, NotebookLM/SRC, Evidence Pack | Show only when actually integrated; manual handoff may be documented separately |
| T2 Advisory | AI WebView, multi-AI chat, roles, debate, review, synthesis | Existing foundation; preserve current functionality |
| T3 Builder | Builder handoff, AI Studio Build, prototype/scaffold, artifact preview | Future/PoC unless current branch proves otherwise |
| T4 Engineering | Project Viewer, GitHub Connector, IDE/Agent Connector, workspace/Gateway | Future/PoC unless current branch proves otherwise |
| T5 SDLC | Task/dependency state, agent execution, checkpoint, QA, rework, delivery | Future/PoC unless current branch proves otherwise |

Use empty/reserved tool-window slots only in design documentation, not as clickable fake controls in the released UI.

---

## 7. Acceptance checklist

### Structure
- [ ] Four-edge IDE-style shell is present: top, left, right, bottom.
- [ ] Rails sit directly against the window edges.
- [ ] Left and right docks collapse to narrow rails.
- [ ] Bottom Tool Window is collapsed by default.
- [ ] AI WebView and AI Chat remain visible side-by-side by default.
- [ ] Both central panes remain large, resizable and usable.
- [ ] Workflow control shelf remains directly accessible above the central panes.
- [ ] Layout fills the available window height; no large unexplained empty band below the workspace.

### Feature preservation
- [ ] All six workflow presets remain available and behave as before.
- [ ] Enabled, standby, target, focus and role concepts remain distinct.
- [ ] Provider open/login/reload/reconnect/report/Real Page/Text View controls remain.
- [ ] Provider warnings and statuses remain visible.
- [ ] Session create/select/rename/delete/switch/collapse remain.
- [ ] Transcript, provider filter, Markdown, notices and scrolling remain.
- [ ] Composer, file insertion, drag/drop, attachments, send, stop and disabled states remain.
- [ ] Replay, snapshot list, refresh, replay, delete and recovery states remain.
- [ ] Settings, diagnostics, event log, debug bundle and update controls remain.
- [ ] Preflight, timeout, checkpoint, session checkpoint and report-preview dialogs remain.
- [ ] Developer Echo test tools remain accessible in development builds, outside transcript.

### Technical safety
- [ ] No Rust/Tauri backend changes.
- [ ] No provider adapter/injected script/bridge changes.
- [ ] No workflow graph/execution semantics changes.
- [ ] No persistence or snapshot schema changes.
- [ ] No new fake connectors or mock functionality.
- [ ] Native WebView bounds remain synchronized after resize, dock open/close and window resize.
- [ ] No overlapping native WebViews over modals/menus or controls.
- [ ] No missing callbacks, broken buttons, clipped controls or horizontal overflow.
- [ ] Build/typecheck/tests pass, with actual commands and results reported honestly.

### Visual QA
- [ ] Compare before/after screenshots at the same window dimensions.
- [ ] Test at 1280 px, 1440 px and 1920 px desktop widths.
- [ ] Check expanded and collapsed left dock.
- [ ] Check expanded and collapsed right dock.
- [ ] Check Bottom Tool Window open/closed.
- [ ] Check WebView/Chat resize and swap/maximize if supported.
- [ ] Check long transcript, long workflow labels and narrow window behavior.
- [ ] Check keyboard focus, tooltip, hover, selected and disabled states.

---

## 8. Repository files to inspect first

At minimum inspect these files in the **actual checked-out branch**:

### Main UI composition and styles
- `projects/multi-ai-chat-desktop/src/App.tsx`
- `projects/multi-ai-chat-desktop/src/styles.css`
- `projects/multi-ai-chat-desktop/src/main.tsx`

### Current UI components
- `projects/multi-ai-chat-desktop/src/ui/ConversationSidebar.tsx`
- `projects/multi-ai-chat-desktop/src/ui/FocusPane.tsx`
- `projects/multi-ai-chat-desktop/src/ui/PresetCatalog.tsx`
- `projects/multi-ai-chat-desktop/src/ui/TargetChips.tsx`
- `projects/multi-ai-chat-desktop/src/ui/ProviderSelectionPanel.tsx`
- `projects/multi-ai-chat-desktop/src/ui/InputBar.tsx`
- `projects/multi-ai-chat-desktop/src/ui/ChatArea.tsx`
- `projects/multi-ai-chat-desktop/src/ui/ProcessTrace.tsx`
- `projects/multi-ai-chat-desktop/src/ui/ReplayPanel.tsx`
- `projects/multi-ai-chat-desktop/src/ui/SettingsModal.tsx`
- `projects/multi-ai-chat-desktop/src/ui/PreflightDialog.tsx`
- `projects/multi-ai-chat-desktop/src/ui/CheckpointCard.tsx`
- `projects/multi-ai-chat-desktop/src/ui/StepTimeoutDialog.tsx`
- `projects/multi-ai-chat-desktop/src/ui/SessionCheckpointNotice.tsx`
- `projects/multi-ai-chat-desktop/src/ui/ReportPreviewDialog.tsx`
- `projects/multi-ai-chat-desktop/src/ui/presetCatalogData.ts`
- `projects/multi-ai-chat-desktop/src/ui/processTraceModel.ts`
- `projects/multi-ai-chat-desktop/src/ui/presentation.ts`

### Workflow and type references (read-only for this task)
- `projects/multi-ai-chat-desktop/src/workflow/graph/types.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/freeGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/debateGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/consultGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/codingGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/roundtableGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/brainstormGraph.ts`
- `projects/multi-ai-chat-desktop/src/workflow/graph/preflight.ts`

### Factory direction documents (read-only context)
- `AI_CONTEXT.md`
- `docs/architecture/factory-architecture.md`
- `docs/architecture/multi-ai-chat-workbench.md`
- `docs/operations/ai-coordination/AI_WORKFLOW.md`
- `docs/operations/ai-coordination/memory/APPROVED_DECISIONS.md` (especially MEM-019)

---

## 9. Required response before code edits

Before making any change, return:

1. **Existing UI inventory:** every existing region, component and user-visible control.
2. **Target layout map:** old region → new region, with no feature omitted.
3. **Feature disposition table:** Keep in place / Move / Restyle / Development-only relocation.
4. **Files to change:** exact files and the purpose of each change.
5. **Files explicitly not to change:** backend, Rust, adapters, bridge, workflow graph, persistence and data contracts.
6. **Risk list:** especially native WebView bounds, resizers, overlays, session state and workflow-running states.
7. **Discrepancies:** screenshot vs source branch differences; report without guessing.

Only after this audit is complete should implementation begin. Implement in small, reviewable batches. After each batch, show a screenshot and a feature-preservation checklist. Do not combine the entire redesign into one uncontrolled edit.

## 10. One-sentence design rule

**Keep every existing capability and the way it works; reorganize the desktop into a four-edge IDE Workbench where AI WebView and AI Chat dominate the center, while all auxiliary tools dock to the edges and future Factory modules appear only when they are real.**

---

# ADDENDUM A — Workflow invariants and feature-preservation contract

**This addendum is normative and takes precedence over any shorter workflow description elsewhere in this handoff.** It is based on the repository's workflow specification (`docs/SPEC.md` §9–§11), README workflow table, graph definitions under `src/workflow/graph/`, and current UI component source. It clarifies the exact behavior the UI must continue to represent. It does not authorize backend changes.

## A1. Provider state and participation rules

Keep the following separate in state, labels, and controls:

1. `enabledProviders`: catalog providers enabled in Settings. The enabled set must contain at least two providers.
2. `standbyProvider`: exactly one standby provider, which must also be in the enabled set. A standby provider is not an active/sending provider.
3. `activeProviders`: enabled providers excluding standby.
4. `targets`: the user-selected subset of active providers used by the next workflow. By default all active providers are targets; after the user narrows the selection, do not silently re-add providers.
5. `focusProvider`: the provider whose page is currently shown in the central WebView stage.
6. `modeRoles`: role-to-provider assignments for role-based workflows.

Do not conflate these sets. Changing Focus must not change Targets. Changing Targets must not alter Enabled/Standby. A provider chip must keep its existing sendability semantics.

The provider connection surface distinguishes these states:

- `no-webview`: provider WebView is not loaded/open.
- `needs-login`: login is logged out or blocked.
- `stale`: DOM state is unknown or the provider is considered stale by the watchdog.
- `ready`: provider is sendable.

Keep the catalog of twelve providers and derive which are enabled/active/standby from persisted settings. Do not hard-code the screenshot's four visible provider chips as the complete provider catalog or as immutable defaults.

## A2. Exact built-in workflow behavior — must not be redesigned as a different process

The six visible presets are UI representations of these existing workflows:

| Preset | Exact observable sequence/behavior to preserve |
|---|---|
| Free | Fan out to the selected sendable targets in parallel (`Promise.all` behavior). A provider-level error is isolated/swallowed so the other providers can still return; show an error state/badge for the failing provider rather than converting the whole fan-out into a different serial workflow. Non-sendable providers are excluded in Free mode. |
| Debate | Any selected providers outside the four core role assignments contribute first; then `Pro → Con → Judge → Summary/Synthesis`. Each later role receives the prior outputs required by its prompt. Preserve the configured role-to-provider mapping. |
| Consult | Any selected providers outside the four core role assignments contribute first; then `First` and `Second` produce independent initial answers in parallel; then `Reviewer → Summary/Final`. `First` and `Second` must be assigned to distinct providers. Preserve the role mapping and conditional handling of failed/skipped initial answers. |
| Coding | Any selected providers outside the four core role assignments contribute to planning first; then preserve all eight sequential steps: `PlannerSpec → ReviewerSpec → CoderV1 → ReviewerCode → TesterCases → CoderV2 → PlannerAcceptance → CoderFinal`. Preserve the role assignments and pass the appropriate earlier outputs into later steps. |
| Roundtable | Five rounds. Every selected target participates in every round, sequentially. Each speaker receives accumulated history from earlier speeches in the same run, including earlier speakers in the current round. |
| Brainstorm | Twelve rounds. Every selected target participates in every round, sequentially, with rotating speaker order and accumulated same-run history. Preserve its five creative phases and final decision-ready synthesis behavior. The default four-provider selection therefore represents 48 contributions; do not simplify it into a normal parallel fan-out. |

For Debate, Consult, and Coding, selected providers outside the core role assignments are **additional contributors**, not replacements for the core sequence. For Roundtable and Brainstorm, the selected providers themselves define the speaking seats for every round. This distinction must be visible enough that the user understands who is participating and why.

## A3. Preflight, error, timeout and cancellation behavior

- All structured/non-Free presets run preflight against every selected participant before starting. Do not auto-exclude an unavailable selected participant or silently substitute another provider.
- If a selected structured-workflow participant is unavailable, show the existing recovery choices: open/login/promote the provider where applicable, reassign the relevant role, change selection/settings, or switch mode. Consult also requires at least two selected participants and distinct providers for First/Second.
- Free mode keeps its distinct behavior: non-sendable targets are excluded; failures are per-provider and do not turn the whole run into a serial abort.
- A normal serial workflow error/timeout aborts by default unless the user explicitly chooses a supported recovery action.
- Step timeout has a countdown and exactly these actions: **Retry** (rerun only the current step), **Skip** (pass the existing skipped-response sentinel, currently `(no response — skipped)`, into downstream prompts), and **Cancel** (abort the workflow). Do not reinterpret Skip as a retry or silently stop-click an in-flight provider; Skip does not issue the provider stop-click.
- A persistent provider error in Brainstorm follows the existing explicit recovery UI: **Retry / Skip / Cancel**. Preserve its special pause/recovery behavior rather than applying a new generic policy.
- Cancel preserves the existing abort behavior and best-effort stop action for providers with an in-flight step.
- Do not automatically add human confirmation to every built-in workflow step. The shipped built-in sequences remain auto-for-parity by default. Render the existing Checkpoint Card only when the current runtime/setting actually produces a pending checkpoint; preserve Confirm, Skip and Edit in Provider behavior when present.

## A4. Workflow status and Process Trace must use the existing events

The existing engine emits:

- `WORKFLOW_STATUS` before/after workflow steps.
- `ROLE_ASSIGNMENT` before provider-role steps.
- Provider response progress/completion events (`RESPONSE_CHUNK` / `RESPONSE_DONE`).

The UI's status labels, role badges and Process Trace must continue to derive from these existing events and existing workflow state. Do not create a parallel mock progress engine, invent step completion, or infer success from a provider page merely being open. Preserve pending/active/done, role/provider identity, detail preview, and opening full step content where available.

## A5. Conversation continuity and session rules

- Sending another request from the bottom composer continues the same application conversation/session context.
- Creating a new conversation establishes clean application conversation context and requests a new session from each loaded provider, as the current implementation specifies.
- Roundtable/Brainstorm accumulated history is scoped to that one workflow run; it must not leak into another workflow question or unrelated conversation.
- Preserve existing local session persistence and quota recovery behavior. Do not silently replace or discard session records during layout migration.
- Preserve transcript scroll-to-latest behavior and the ability to jump to a provider's corresponding transcript message from its provider chip.

## A6. Replay, snapshot and graph-version safety

- Preserve the current snapshot model, in-memory last-run state and user-controlled durable snapshot behavior exactly as implemented by the checked-out branch.
- Preserve the four redaction tiers and their meanings: `metadata-only`, `hashes`, `prompt-text`, and `full-local`.
- Replay must use the snapshot's graph id/version and role map. If the stored graph version differs, do not silently run a different graph. Preserve the explicit **Replay with current graph** choice.
- Replay reuses current provider login sessions; it must not restore cookies, browser storage or provider profiles from a snapshot.
- Replay must continue to run through the ordinary workflow event path so Process Trace, timeout, cancellation and result handling remain consistent.
- Keep snapshot deletion/refresh/replay, missing-original-question recovery, graph-version mismatch recovery, provider preflight recovery and completion/error notices.

## A7. Theme, identity, presentation and layout preferences

- Preserve existing theme selection options, including the AI-Sister commemorative theme where available, provider identity/avatar treatments, active-speaker state and accessible contrast/focus behavior. A new default visual theme must not delete the existing theme option or its assets.
- Preserve provider presentation states and transitions (`chip`, `side`, `center`) supported by the checked-out source. At most one provider may own the center presentation. A chip is not automatically equivalent to a sendable loaded WebView.
- Preserve the existing Real Page/Text View switch, center-stage expand/collapse, provider stage selection, manual focus behavior and provider auto-focus behavior where currently implemented.
- Preserve current pane resize and swap behavior, including the divider and drag-to-swap if supported by the branch. If adding dock panels, they must not change the meaning of existing WebView bounds or remove the existing pane resize behavior.
- Preserve layout/session-sidebar preferences and persistence. Do not reset user-selected widths, order or collapsed/expanded state without a deliberate migration plan.

## A8. Native WebView and overlay safety

Provider pages are native Tauri child WebViews, not ordinary DOM/iframe content. Preserve the existing host layout/bounds contract and synchronization path. Any new shell, left/right dock, resizer, collapse/expand, panel swap or window resize must continue to:

- Recalculate and synchronize provider WebView bounds using the existing host/layout functions.
- Keep the DOM controls, resizers, menus and dialogs interactive above native WebViews.
- Use the existing overlay guard/hide/restore behavior for modals and overlapping controls.
- Avoid WebView overlap, clipping, stale bounds, accidental reload, profile deletion or lost provider state during ordinary layout changes.
- Keep one focused/center provider behavior consistent with the current presentation model.

No UI redesign is allowed to alter the provider bridge, automation selectors, adapter scripts, authentication or transport protocol.

## A9. Additional current-source feature checks

The implementation inventory must explicitly verify and retain, where present in the actual branch:

- Response language setting (`auto`, Vietnamese, English) and the existing response-language policy in send/replay.
- Provider-role configuration and its save/cancel behavior.
- Provider access summary: what the adapter reads, writes and cannot access.
- Provider-specific login guidance and open-in-external-browser recovery.
- Adapter update notices and diagnostics/report privacy preview.
- Event-log filtering by provider, event details/status, copy log and export debug bundle.
- Update availability check and release-page action (not an in-app updater if the product does not support one).
- AI-Sister provider avatars/brand assets and the existing theme settings.
- Local supported-text-file insertion behavior, including its allowed extensions and explicit rejection/error handling. Do not claim PDF/DOCX/binary upload support unless the current branch implements it.
- Developer-only Echo/bridge diagnostics, still available in development builds but outside normal conversation content.

## A10. Source consistency findings to resolve before implementation

During this handoff audit of the public `main` tree, the following discrepancies were visible and must be checked against the user's actual local branch before editing:

1. `src/App.tsx` imports `src/ui/GlobalSearchDialog` and `src/ui/workspaceLayout`, but those paths were not present in the recursive `main` tree inspected for this handoff.
2. `App.tsx` passes connection-related props (`connectionTools`, `connectionHeaderAction`, and related props) to `FocusPane`; the `FocusPane` props declaration inspected in the same tree did not declare all of them.
3. `App.tsx` passes `triggerLabel` to `ProviderSelectionPanel`; the component props declaration inspected in the same tree did not declare `triggerLabel`.
4. `PROJECT_STATE.md` records a successful `pnpm verify` for the UI update, but the tree-level discrepancies above do not reconcile with that recorded state from the inspected snapshot alone.

These findings do **not** prove that the user's local checkout has the same issues. The receiving AI must compare local branch, commit SHA and working tree first. Do not fix these discrepancies as part of the UI redesign unless they prevent building the existing baseline; report them separately and ask for approval before making unrelated repairs.

---

# ADDENDUM B — Definition of “preserved”

A feature is not considered preserved merely because its button or label remains visible. It is preserved only when all of the following remain true:

1. The control is present and reachable in the new layout.
2. It retains the same state source and selected/current value.
3. It calls the same existing callback/action or an exactly equivalent frontend wrapper.
4. Disabled/loading/error/ready states remain accurate.
5. Keyboard behavior, focus behavior and accessibility labels remain functional.
6. Its effects on provider selection, workflow, session, snapshot or native WebView state are unchanged.
7. It passes its existing component/integration tests, plus layout regression tests.

The receiving AI must provide a before/after mapping row for **every existing control** and name the test/evidence used to verify it. If no test covers a control, label it `NOT VERIFIED`; do not mark it as preserved based on appearance alone.

**Workflow preservation acceptance:** compare the existing workflow graphs, selected-provider resolution, preflight, event sequence, timeout/retry/skip/cancel semantics and replay behavior before and after. The UI refactor must consume the same engine and contracts. Do not edit graph definitions, prompts, role defaults, execution policies, event payloads, snapshot schemas or provider adapters.
