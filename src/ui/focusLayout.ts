import { DEFAULT_DOCK_CONSTRAINTS, clamp } from './dockLayout';

export const DEFAULT_FOCUS_PANE_WIDTH = 560;

export const DEFAULT_FOCUS_LAYOUT_CONSTRAINTS = {
  minFocusPaneWidth: 420,
  minCenterWidth: DEFAULT_DOCK_CONSTRAINTS.minCenterWidth,
  resizerWidth: DEFAULT_DOCK_CONSTRAINTS.resizerWidth,
};

export function clampFocusPaneWidth(
  width: number,
  containerWidth: number,
  constraints = DEFAULT_FOCUS_LAYOUT_CONSTRAINTS,
): number {
  const maxWidth = Math.max(
    constraints.minFocusPaneWidth,
    containerWidth - constraints.minCenterWidth - constraints.resizerWidth,
  );
  return clamp(Math.round(width), constraints.minFocusPaneWidth, maxWidth);
}

export function focusGridTemplateColumns(
  focusPaneWidth: number,
  constraints = DEFAULT_FOCUS_LAYOUT_CONSTRAINTS,
): string {
  return `${Math.round(focusPaneWidth)}px ${constraints.resizerWidth}px minmax(${constraints.minCenterWidth}px, 1fr)`;
}

export function dragFocusPaneWidth(startWidth: number, pointerDelta: number, minWidth: number, maxWidth: number): number {
  return clamp(Math.round(startWidth + pointerDelta), minWidth, maxWidth);
}

export function nonEmptyRect(rect: DOMRectReadOnly | null | undefined): DOMRectReadOnly | undefined {
  if (!rect || rect.width <= 0 || rect.height <= 0) return undefined;
  return rect;
}

export type CenterStagePresentationState = 'chip' | 'side' | 'center';
export type CenterStageWebviewState = 'none' | 'creating' | 'loaded';

export function throttleWithFrame(fn: () => void, scheduleFrame?: (cb: () => void) => number): () => void {
  let scheduled = false;
  const executor = () => {
    scheduled = false;
    fn();
  };

  return () => {
    if (scheduled) return;
    scheduled = true;
    // Resolved lazily (only once the returned handler actually fires) so constructing
    // this wrapper during SSR/tests, where requestAnimationFrame is undefined, is safe.
    const schedule = scheduleFrame ?? requestAnimationFrame;
    schedule(executor);
  };
}

export async function driveCenteredProviderToStage<TProvider extends string>({
  provider,
  presentation,
  webview,
  bounds,
  setBounds,
}: {
  provider: TProvider;
  presentation: CenterStagePresentationState;
  webview: CenterStageWebviewState;
  bounds: DOMRectReadOnly | null | undefined;
  setBounds: (provider: TProvider, bounds: DOMRectReadOnly) => Promise<unknown>;
}): Promise<void> {
  const rect = nonEmptyRect(bounds);
  if (presentation !== 'center' || webview !== 'loaded' || !rect) return;
  await setBounds(provider, rect);
}

export function createLatestTaskQueue<K>(
  onError: (key: K, reason: unknown) => void,
  delayMs = 16,
): (key: K, task: () => Promise<void>) => void {
  const timers = new Map<K, ReturnType<typeof globalThis.setTimeout>>();
  const latestTasks = new Map<K, () => Promise<void>>();
  const generations = new Map<K, number>();

  return (key: K, task: () => Promise<void>) => {
    latestTasks.set(key, task);
    const generation = (generations.get(key) ?? 0) + 1;
    generations.set(key, generation);

    const existingTimer = timers.get(key);
    if (existingTimer !== undefined) {
      globalThis.clearTimeout(existingTimer);
    }

    const timer = globalThis.setTimeout(() => {
      timers.delete(key);
      const currentTask = latestTasks.get(key);
      if (!currentTask || generations.get(key) !== generation) return;
      void currentTask().catch((reason: unknown) => {
        if (generations.get(key) === generation) {
          onError(key, reason);
        }
      });
    }, delayMs);

    timers.set(key, timer);
  };
}
