export type RightToolId = 'providers' | 'inspector';
export type BottomToolId = 'trace' | 'diagnostics' | 'echo';

export interface WorkspaceLayoutState {
  panelsSwapped: boolean;
  centerSplitRatio: number;
  chatPaneHeight: number;
  focusStageHeight: number | null;
  leftSidebarOpen: boolean;
  rightTool: RightToolId | null;
  rightPinned: boolean;
  bottomTool: BottomToolId | null;
  bottomHeight: number;
}

const WORKSPACE_LAYOUT_STORAGE_KEY = 'mac_four_edge_workbench_layout_v3';
const MIN_SPLIT_RATIO = 0.28;
const MAX_SPLIT_RATIO = 0.78;
const MIN_STAGE_HEIGHT = 180;
const MAX_STAGE_HEIGHT = 1100;
const MIN_BOTTOM_HEIGHT = 150;
const MAX_BOTTOM_HEIGHT = 420;
const MIN_CHAT_PANE_HEIGHT = 420;
const MAX_CHAT_PANE_HEIGHT = 1200;

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayoutState = {
  panelsSwapped: false,
  centerSplitRatio: 0.5,
  chatPaneHeight: 590,
  focusStageHeight: null,
  leftSidebarOpen: true,
  rightTool: null,
  rightPinned: true,
  bottomTool: null,
  bottomHeight: 220,
};

function clampSplitRatio(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.centerSplitRatio;
  }
  return Math.max(MIN_SPLIT_RATIO, Math.min(MAX_SPLIT_RATIO, value));
}

function clampFocusStageHeight(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(MIN_STAGE_HEIGHT, Math.min(MAX_STAGE_HEIGHT, Math.round(value)));
}

function clampBottomHeight(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.bottomHeight;
  }
  return Math.max(MIN_BOTTOM_HEIGHT, Math.min(MAX_BOTTOM_HEIGHT, Math.round(value)));
}

function clampChatPaneHeight(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.chatPaneHeight;
  }
  return Math.max(MIN_CHAT_PANE_HEIGHT, Math.min(MAX_CHAT_PANE_HEIGHT, Math.round(value)));
}

function validRightTool(value: unknown): RightToolId | null {
  return value === 'providers' || value === 'inspector' ? value : null;
}

function validBottomTool(value: unknown): BottomToolId | null {
  if (value === 'trace' || value === 'diagnostics') return value;
  if (value === 'echo' && import.meta.env.DEV) return value;
  return null;
}

export function loadWorkspaceLayout(): WorkspaceLayoutState {
  try {
    const raw = globalThis.localStorage?.getItem(WORKSPACE_LAYOUT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WORKSPACE_LAYOUT };
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState>;
    return {
      panelsSwapped: parsed.panelsSwapped === true,
      centerSplitRatio: clampSplitRatio(parsed.centerSplitRatio),
      chatPaneHeight: clampChatPaneHeight(parsed.chatPaneHeight),
      focusStageHeight: clampFocusStageHeight(parsed.focusStageHeight),
      leftSidebarOpen: parsed.leftSidebarOpen !== false,
      rightTool: validRightTool(parsed.rightTool),
      rightPinned: parsed.rightPinned !== false,
      bottomTool: validBottomTool(parsed.bottomTool),
      bottomHeight: clampBottomHeight(parsed.bottomHeight),
    };
  } catch {
    return { ...DEFAULT_WORKSPACE_LAYOUT };
  }
}

export function saveWorkspaceLayout(layout: WorkspaceLayoutState): void {
  try {
    globalThis.localStorage?.setItem(
      WORKSPACE_LAYOUT_STORAGE_KEY,
      JSON.stringify({
        panelsSwapped: Boolean(layout.panelsSwapped),
        centerSplitRatio: clampSplitRatio(layout.centerSplitRatio),
        chatPaneHeight: clampChatPaneHeight(layout.chatPaneHeight),
        focusStageHeight: clampFocusStageHeight(layout.focusStageHeight),
        leftSidebarOpen: Boolean(layout.leftSidebarOpen),
        rightTool: validRightTool(layout.rightTool),
        rightPinned: Boolean(layout.rightPinned),
        bottomTool: validBottomTool(layout.bottomTool),
        bottomHeight: clampBottomHeight(layout.bottomHeight),
      }),
    );
  } catch {
    // Ignore storage restriction errors in web preview.
  }
}
