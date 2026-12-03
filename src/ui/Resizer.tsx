import type { KeyboardEvent, PointerEvent } from 'react';

export function Resizer({
  label,
  axis = 'x',
  onDrag,
  value,
  min,
  max,
}: {
  label: string;
  axis?: 'x' | 'y';
  onDrag: (delta: number, phase: 'start' | 'move' | 'end') => void;
  value: number;
  min: number;
  max: number;
}) {
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startPos = axis === 'y' ? event.clientY : event.clientX;
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    document.body.style.cursor = axis === 'y' ? 'row-resize' : 'col-resize';
    onDrag(0, 'start');

    const onPointerMove = (moveEvent: globalThis.PointerEvent) => {
      const pos = axis === 'y' ? moveEvent.clientY : moveEvent.clientX;
      onDrag(pos - startPos, 'move');
    };
    const onPointerUp = (upEvent: globalThis.PointerEvent) => {
      const pos = axis === 'y' ? upEvent.clientY : upEvent.clientX;
      onDrag(pos - startPos, 'end');
      document.body.style.cursor = '';
      if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let delta: number | undefined;
    const step = event.shiftKey ? 64 : 16;
    if (axis === 'x') {
      if (event.key === 'ArrowLeft') delta = -step;
      if (event.key === 'ArrowRight') delta = step;
    } else {
      if (event.key === 'ArrowUp') delta = -step;
      if (event.key === 'ArrowDown') delta = step;
    }
    if (event.key === 'Home') delta = min - value;
    if (event.key === 'End') delta = max - value;
    if (delta === undefined) return;
    event.preventDefault();
    onDrag(0, 'start');
    onDrag(delta, 'end');
  };

  return (
    <div
      aria-label={label}
      role="separator"
      aria-orientation={axis === 'y' ? 'horizontal' : 'vertical'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      className="ai-sister-width-resizer h-full bg-zinc-50 dark:bg-zinc-900 transition-colors"
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <span className="ai-sister-resizer-cursor" aria-hidden="true">
        {axis === 'y' ? '↕' : '↔'}
      </span>
    </div>
  );
}
