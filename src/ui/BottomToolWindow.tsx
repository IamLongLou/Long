import { useMemo, useState } from 'react';
import { ALL_AI_PROVIDERS } from '../../shared/constants';
import { EchoPanel } from '../dev/EchoPanel';
import { filterEventLogByProvider, providerName, type EventLogProviderFilter } from '../diagnostics/eventLog';
import type { Locale } from '../i18n/resolve';
import { t } from '../i18n/t';
import { ProcessTrace } from './ProcessTrace';
import type { ProcessTraceState } from './processTraceModel';
import { Resizer } from './Resizer';
import { useEventLog } from './useEventLog';
import type { BottomToolId } from './workspaceLayout';

export function BottomToolWindow({
  activeTool,
  height,
  onSelectTool,
  onResizeHeight,
  onClose,
  locale,
  processTrace,
  onTraceDetailOpenChange,
  onOpenSettingsDiagnostics,
}: {
  activeTool: BottomToolId;
  height: number;
  onSelectTool: (tool: BottomToolId) => void;
  onResizeHeight: (deltaY: number, phase: 'start' | 'move' | 'end') => void;
  onClose: () => void;
  locale: Locale;
  processTrace?: ProcessTraceState;
  onTraceDetailOpenChange?: (open: boolean) => void;
  onOpenSettingsDiagnostics?: () => void;
}) {
  const isVi = locale === 'vi';
  const events = useEventLog();
  const [providerFilter, setProviderFilter] = useState<EventLogProviderFilter>('all');
  const filteredEvents = useMemo(
    () => filterEventLogByProvider(events, providerFilter),
    [events, providerFilter],
  );
  const tabs: { id: BottomToolId; label: string; count?: number }[] = [
    { id: 'trace', label: t('processTrace.title', locale), count: processTrace?.steps.length },
    { id: 'diagnostics', label: isVi ? 'Chẩn đoán' : 'Diagnostics', count: filteredEvents.length },
    ...(import.meta.env.DEV ? [{ id: 'echo' as const, label: 'Dev Echo' }] : []),
  ];

  return (
    <section
      aria-label={isVi ? 'Cửa sổ công cụ phía dưới' : 'Bottom Tool Window'}
      style={{ height }}
      className="workbench-bottom-dock flex shrink-0 flex-col border-t border-[var(--app-line)] bg-[var(--app-surface)]"
    >
      <div className="h-2 shrink-0">
        <Resizer
          label={isVi ? 'Đổi chiều cao cửa sổ đáy' : 'Resize bottom tool window'}
          axis="y"
          onDrag={onResizeHeight}
          value={height}
          min={150}
          max={420}
        />
      </div>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--app-line)] px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTool(tab.id)}
              aria-pressed={activeTool === tab.id}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                activeTool === tab.id
                  ? 'bg-[color-mix(in_srgb,var(--app-accent)_16%,var(--app-soft))] text-[var(--app-ink)]'
                  : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' ? (
                <span className="font-mono text-[10.5px] tabular-nums opacity-75">{tab.count}</span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {activeTool === 'diagnostics' ? (
            <>
              <select
                aria-label={t('settings.provider', locale)}
                value={providerFilter}
                onChange={(event) => setProviderFilter(event.target.value as EventLogProviderFilter)}
                className="h-6 rounded border border-[var(--app-line)] bg-[var(--app-page)] px-1.5 text-[11px] text-[var(--app-ink)]"
              >
                <option value="all">{t('settings.all', locale)}</option>
                {ALL_AI_PROVIDERS.map((provider) => (
                  <option key={provider} value={provider}>
                    {providerName(provider)}
                  </option>
                ))}
              </select>
              {onOpenSettingsDiagnostics ? (
                <button
                  type="button"
                  onClick={onOpenSettingsDiagnostics}
                  className="workbench-btn !py-0.5 !px-2 text-[11px]"
                >
                  {t('settings.exportDebugBundle', locale)}
                </button>
              ) : null}
            </>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            title={t('settings.close', locale)}
            aria-label={t('settings.close', locale)}
            className="workbench-icon-btn text-xs"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {activeTool === 'trace' ? (
          processTrace ? (
            <ProcessTrace trace={processTrace} locale={locale} onDetailOpenChange={onTraceDetailOpenChange} />
          ) : (
            <p className="text-xs text-[var(--app-muted)]">{t('processTrace.waitingEvents', locale)}</p>
          )
        ) : null}

        {activeTool === 'diagnostics' ? (
          filteredEvents.length === 0 ? (
            <p className="text-xs text-[var(--app-muted)]">{t('settings.noDiagnosticEvents', locale)}</p>
          ) : (
            <ol className="divide-y divide-[var(--app-line)] rounded border border-[var(--app-line)] text-xs">
              {filteredEvents
                .slice(-50)
                .reverse()
                .map((event, index) => (
                  <li key={`${event.ts}-${event.kind}-${index}`} className="grid grid-cols-[5.5rem_7.5rem_minmax(0,1fr)] items-center gap-2 px-2.5 py-1.5">
                    <span className="font-mono text-[11px] tabular-nums text-[var(--app-muted)]">
                      {new Date(event.ts).toLocaleTimeString(locale, { hour12: false })}
                    </span>
                    <span className="truncate font-mono text-[11px] text-[var(--app-accent)]">{event.kind}</span>
                    <span className="truncate text-[var(--app-ink)]">
                      {event.provider ? `[${event.provider}] ` : ''}
                      {event.summary}
                    </span>
                  </li>
                ))}
            </ol>
          )
        ) : null}

        {activeTool === 'echo' && import.meta.env.DEV ? <EchoPanel /> : null}
      </div>
    </section>
  );
}
