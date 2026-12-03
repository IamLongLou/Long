import { useState } from 'react';
import { AI_PROVIDERS, ALL_AI_PROVIDERS, DEFAULT_STANDBY_PROVIDER } from '../../shared/constants';
import type { AIProvider } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { activeProvidersForStandby, type AppSettings } from './settingsModel';

export function ProviderSelectionPanel({
  triggerLabel,
  settings,
  disabled,
  workflowRunning,
  onEnabledChange,
  onStandbyChange,
  inline = false,
}: {
  triggerLabel?: string;
  settings: AppSettings;
  disabled: boolean;
  workflowRunning: boolean;
  onEnabledChange: (provider: AIProvider, enabled: boolean) => Promise<void>;
  onStandbyChange: (provider: AIProvider) => Promise<void>;
  inline?: boolean;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const unavailable = disabled || saving;

  const update = async (operation: () => Promise<void>) => {
    if (unavailable) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await operation();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <details className={inline ? 'w-full' : 'relative'}>
      <summary className="inline-flex cursor-pointer list-none items-center rounded border border-[var(--app-line)] bg-[var(--app-soft)] px-2.5 py-1 text-xs font-medium text-[var(--app-ink)] hover:border-[var(--app-accent)]">
        {triggerLabel ?? t('settings.providers')}
      </summary>
      <section
        className={
          inline
            ? 'mt-2.5 w-full space-y-3 rounded border border-[var(--app-line)] bg-[var(--app-page)] p-2.5'
            : 'absolute right-0 top-full z-50 mt-2 max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] space-y-3 overflow-auto border border-zinc-300 bg-white p-3 shadow-xl dark:border-zinc-700 dark:bg-zinc-950'
        }
      >
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--app-ink)]">
            {t('settings.providers')}
          </h2>
          <p id="provider-selection-description" className="mt-1 text-[11px] leading-relaxed text-[var(--app-muted)]">
            {t('settings.providersDescription')}
          </p>
        </div>
        <label className="block text-xs text-[var(--app-muted)]">
          <span className="mb-1 block font-medium text-[var(--app-ink)]">{t('settings.providersSelect')}</span>
          <select
            value={settings.standbyProvider}
            disabled={unavailable}
            aria-describedby="provider-selection-description"
            title={workflowRunning ? t('input.workflowRunning') : undefined}
            onChange={(event) => void update(() => onStandbyChange(event.target.value as AIProvider))}
            className="w-full min-w-0 rounded border border-[var(--app-line)] bg-[var(--app-surface)] px-2 py-1.5 text-xs text-[var(--app-ink)] outline-none focus:border-[var(--app-accent)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {settings.enabledProviders.map((provider) => (
              <option key={provider} value={provider}>
                {AI_PROVIDERS[provider].name}{provider === DEFAULT_STANDBY_PROVIDER ? ` — ${t('settings.providersDefault')}` : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t('settings.providers')}>
          {ALL_AI_PROVIDERS.map((provider) => {
            const enabled = settings.enabledProviders.includes(provider);
            return (
              <label key={provider} className="flex min-w-0 items-center gap-1.5 rounded border border-[var(--app-line)] bg-[var(--app-surface)] px-2 py-1.5 text-[11.5px] text-[var(--app-ink)]">
                <input
                  type="checkbox"
                  checked={enabled}
                  disabled={unavailable || (enabled && settings.enabledProviders.length <= 2)}
                  aria-label={`${AI_PROVIDERS[provider].name} ${t('settings.providers')}`}
                  onChange={(event) => void update(() => onEnabledChange(provider, event.target.checked))}
                  className="h-3.5 w-3.5 shrink-0 accent-sky-500"
                />
                <span className="min-w-0 truncate">{AI_PROVIDERS[provider].name}</span>
              </label>
            );
          })}
        </div>
        {workflowRunning ? (
          <p className="text-xs text-[var(--app-muted)]">{t('input.workflowRunning')}</p>
        ) : null}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('settings.providers')}>
          {activeProvidersForStandby(settings.standbyProvider, settings.enabledProviders).map((provider) => (
            <span key={provider} className="rounded border border-emerald-500/40 bg-emerald-950/35 px-2 py-0.5 text-[11px] text-emerald-300">
              {AI_PROVIDERS[provider].name} · {t('settings.providerActive')}
            </span>
          ))}
          <span className="rounded border border-[var(--app-line)] bg-[var(--app-soft)] px-2 py-0.5 text-[11px] text-[var(--app-muted)]">
            {AI_PROVIDERS[settings.standbyProvider].name} · {t('settings.providerStandby')}
          </span>
        </div>
        {saveFailed ? (
          <p className="text-xs text-red-400" role="alert">{t('settings.saveFailed')}</p>
        ) : null}
      </section>
    </details>
  );
}