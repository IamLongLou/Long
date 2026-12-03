import { useMemo, useState } from 'react';
import { AI_PROVIDERS, ALL_AI_PROVIDERS, CHAT_MODES, DEFAULT_STANDBY_PROVIDER } from '../../shared/constants';
import type { AIProvider, ChatMode, ProviderState, WorkflowPresetId } from '../../shared/types';
import type { Locale } from '../i18n/resolve';
import { formatI18n, t } from '../i18n/t';
import { isSendable } from '../workflow/sendability';
import { buildAdapterPermissionSummary } from './adapterPermissions';
import { AiSisterAvatar } from './AiSisterTheme';
import { AdapterAccessPanel } from './FocusPane';
import {
  MODE_ROLE_FIELDS,
  MODE_ROLE_LABEL_KEYS,
  MODE_ROLE_MODE_LABEL_KEYS,
  assignModeRole,
  type ModeRoleAssignments,
} from './modeRoleAssignment';
import { PRESET_CATALOG } from './presetCatalogData';
import { chipState } from './providerChipState';
import type { AppSettings } from './settingsModel';
import { TargetChips } from './TargetChips';
import type { RightToolId } from './workspaceLayout';

export function RightToolWindow({
  activeTool,
  pinned,
  onSelectTool,
  onTogglePinned,
  onClose,
  locale,
  settings,
  settingsLoaded,
  isProcessing,
  states,
  activeProviders,
  centeredProvider,
  targets,
  mode,
  presetId,
  onTargetsChange,
  onEnabledChange,
  onStandbyChange,
  onModeRolesChange,
  onActivateProvider,
  onOpenLogin,
}: {
  activeTool: RightToolId;
  pinned: boolean;
  onSelectTool: (tool: RightToolId) => void;
  onTogglePinned: () => void;
  onClose: () => void;
  locale: Locale;
  settings: AppSettings;
  settingsLoaded: boolean;
  isProcessing: boolean;
  states: Record<AIProvider, ProviderState>;
  activeProviders: readonly AIProvider[];
  centeredProvider?: AIProvider;
  targets: AIProvider[];
  mode: ChatMode;
  presetId: WorkflowPresetId;
  onTargetsChange: (next: AIProvider[]) => void;
  onEnabledChange: (provider: AIProvider, enabled: boolean) => Promise<void>;
  onStandbyChange: (provider: AIProvider) => Promise<void>;
  onModeRolesChange: (nextRoles: ModeRoleAssignments) => Promise<void>;
  onActivateProvider: (provider: AIProvider) => Promise<void>;
  onOpenLogin: (provider: AIProvider) => Promise<void>;
}) {
  const isVi = locale === 'vi';
  const [savingProvider, setSavingProvider] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [accessProvider, setAccessProvider] = useState<AIProvider>(() => centeredProvider ?? activeProviders[0] ?? 'chatgpt');
  const activePreset = PRESET_CATALOG.find((preset) => preset.id === (presetId ?? mode)) ?? PRESET_CATALOG[0];
  const roleModeKey: keyof ModeRoleAssignments | null =
    presetId === 'brainstorm'
      ? 'roundtable'
      : mode === 'free'
        ? null
        : mode;

  const participantCount = targets.length || activeProviders.length || 0;
  const presetDesc = formatI18n(t(activePreset.descriptionKey, locale), {
    participants: participantCount,
    contributions: participantCount * (activePreset.id === 'brainstorm' ? 12 : activePreset.id === 'roundtable' ? 5 : 0),
    estimatedMinutes: Math.ceil(activePreset.estMinutes * Math.max(1, participantCount) / 4),
    estimatedMinutesMax: Math.ceil(activePreset.estMinutes * Math.max(1, participantCount) / 4) * 2,
  });
  const presetCost = formatI18n(t(activePreset.costLabelKey, locale), {
    participants: participantCount,
    contributions: participantCount * (activePreset.id === 'brainstorm' ? 12 : activePreset.id === 'roundtable' ? 5 : 0),
    estimatedMinutes: Math.ceil(activePreset.estMinutes * Math.max(1, participantCount) / 4),
    estimatedMinutesMax: Math.ceil(activePreset.estMinutes * Math.max(1, participantCount) / 4) * 2,
  });

  const inspectedProvider = ALL_AI_PROVIDERS.includes(accessProvider) ? accessProvider : (centeredProvider ?? 'chatgpt');
  const accessSummary = useMemo(
    () => buildAdapterPermissionSummary(inspectedProvider, undefined, locale),
    [inspectedProvider, locale],
  );

  const controlsDisabled = !settingsLoaded || isProcessing || savingProvider !== null;

  const runSettingChange = async (key: string, op: () => Promise<void>) => {
    if (controlsDisabled) return;
    setSavingProvider(key);
    setSaveFailed(false);
    try {
      await op();
    } catch {
      setSaveFailed(true);
    } finally {
      setSavingProvider(null);
    }
  };

  const enabledList = ALL_AI_PROVIDERS.filter((provider) => settings.enabledProviders.includes(provider));
  const otherList = ALL_AI_PROVIDERS.filter((provider) => !settings.enabledProviders.includes(provider));

  const tabs: { id: RightToolId; label: string }[] = [
    { id: 'providers', label: isVi ? 'Quản lý AI' : 'AI Providers' },
    { id: 'inspector', label: isVi ? 'Quy trình & Vai trò' : 'Workflow & Roles' },
  ];

  const toolClass = pinned
    ? 'workbench-right-dock flex h-full w-[336px] shrink-0 flex-col border-l border-[var(--app-line)] bg-[var(--app-surface)]'
    : 'workbench-right-dock workbench-right-overlay fixed right-[44px] top-[48px] bottom-[26px] z-50 flex w-[356px] flex-col border-l border-[var(--app-line)] bg-[var(--app-surface)] shadow-2xl';

  const renderProviderRow = (provider: AIProvider) => {
    const state = states[provider];
    const enabled = settings.enabledProviders.includes(provider);
    const isActive = activeProviders.includes(provider);
    const isStandby = settings.standbyProvider === provider;
    const ready = isSendable(state);
    const status = chipState(state, 'side', (key) => t(key, locale));
    const cannotDisable = enabled && settings.enabledProviders.length <= 2;

    const statusText = !enabled
      ? (isVi ? 'Chưa bật' : 'Off')
      : isStandby
        ? (isVi ? 'Dự phòng · ' : 'Standby · ') + status.label
        : status.label;

    return (
      <li
        key={provider}
        className="flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs transition-colors hover:bg-[var(--app-soft)]/50"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <AiSisterAvatar provider={provider} size="xs" active={state.thinking} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-medium text-[var(--app-ink)]">
                {AI_PROVIDERS[provider].name}
              </span>
              {isStandby && enabled ? (
                <span className="shrink-0 rounded bg-[var(--app-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--app-muted)]">
                  {isVi ? 'Dự phòng' : 'Standby'}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[var(--app-muted)]">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  !enabled
                    ? 'bg-[var(--app-muted)]/40'
                    : ready
                      ? 'bg-emerald-400'
                      : 'bg-amber-400/80'
                }`}
                aria-hidden="true"
              />
              <span className={enabled && ready ? 'text-emerald-400/90' : 'text-[var(--app-muted)]'}>
                {statusText}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isActive ? (
            <>
              {state.webview === 'loaded' && state.login !== 'logged_in' ? (
                <button
                  type="button"
                  onClick={() => void onOpenLogin(provider)}
                  className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 transition-colors hover:bg-amber-500/20"
                >
                  {t('provider.login', locale)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onActivateProvider(provider)}
                  className="rounded-md border border-[var(--app-line)] bg-[var(--app-soft)] px-2 py-1 text-[11px] font-medium text-[var(--app-ink)] transition-colors hover:border-[var(--app-accent)]/50"
                >
                  {state.webview === 'loaded' ? (isVi ? 'Mở' : 'Focus') : t('provider.open', locale)}
                </button>
              )}
            </>
          ) : null}

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={`${AI_PROVIDERS[provider].name}`}
            title={
              cannotDisable
                ? (isVi ? 'Cần giữ tối thiểu 2 AI đang bật' : 'At least 2 AIs must remain enabled')
                : enabled
                  ? (isVi ? 'Tắt dịch vụ AI này' : 'Disable provider')
                  : (isVi ? 'Bật dịch vụ AI này' : 'Enable provider')
            }
            disabled={controlsDisabled || cannotDisable}
            onClick={() => void runSettingChange(provider, () => onEnabledChange(provider, !enabled))}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              enabled
                ? 'border-[var(--app-accent)]/50 bg-[var(--app-accent)]'
                : 'border-[var(--app-line)] bg-[var(--app-page)]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                enabled ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </li>
    );
  };

  return (
    <aside aria-label={isVi ? 'Cửa sổ công cụ bên phải' : 'Right Tool Window'} className={toolClass}>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--app-line)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-1 rounded-lg bg-[var(--app-page)] p-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTool(tab.id)}
              aria-pressed={activeTool === tab.id}
              className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                activeTool === tab.id
                  ? 'bg-[var(--app-soft)] text-[var(--app-ink)] shadow-sm'
                  : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onTogglePinned}
            title={pinned ? (isVi ? 'Chuyển sang dạng nổi' : 'Float panel') : (isVi ? 'Ghim cố định' : 'Dock panel')}
            aria-label={pinned ? 'Unpin tool window' : 'Dock tool window'}
            className={`workbench-icon-btn ${pinned ? 'text-[var(--app-accent)]' : ''}`}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9.5 2.5 13.5 6.5 11 9l-1.5 3L6 8.5 2.5 12M7.5 7 3.5 3 6.5 2l3 3.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onClose}
            title={t('settings.close', locale)}
            aria-label={t('settings.close', locale)}
            className="workbench-icon-btn"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5 space-y-5">
        {activeTool === 'providers' ? (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--app-ink)]">
                  {isVi ? 'AI nhận tin nhắn' : 'Active targets'}
                </h3>
                <span className="text-[11px] tabular-nums text-[var(--app-muted)]">
                  {targets.length}/{activeProviders.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <TargetChips
                  providers={[...activeProviders]}
                  states={states}
                  selected={targets}
                  onChange={onTargetsChange}
                  disabled={isProcessing}
                  locale={locale}
                />
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--app-ink)]">
                  {isVi ? 'Đang kích hoạt' : 'Enabled AIs'}
                </h3>
                <span className="text-[11px] tabular-nums text-[var(--app-muted)]">
                  {enabledList.length}/{ALL_AI_PROVIDERS.length}
                </span>
              </div>
              <ul className="divide-y divide-[var(--app-line)] overflow-hidden rounded-lg border border-[var(--app-line)] bg-[var(--app-page)]/60">
                {enabledList.map(renderProviderRow)}
              </ul>

              <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--app-line)] bg-[var(--app-page)]/60 px-3 py-2 text-xs">
                <span className="shrink-0 text-[var(--app-muted)]">
                  {isVi ? 'AI dự phòng' : 'Standby AI'}
                </span>
                <select
                  value={settings.standbyProvider}
                  disabled={controlsDisabled}
                  onChange={(event) => void runSettingChange('standby', () => onStandbyChange(event.target.value as AIProvider))}
                  className="min-w-0 max-w-[11rem] rounded-md border border-[var(--app-line)] bg-[var(--app-surface)] px-2 py-1 text-xs text-[var(--app-ink)] outline-none focus:border-[var(--app-accent)] disabled:opacity-50"
                >
                  {settings.enabledProviders.map((provider) => (
                    <option key={provider} value={provider}>
                      {AI_PROVIDERS[provider].name}{provider === DEFAULT_STANDBY_PROVIDER ? ` (${isVi ? 'Mặc định' : 'Default'})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              {saveFailed ? (
                <p className="text-xs text-red-400" role="alert">{t('settings.saveFailed', locale)}</p>
              ) : null}
            </section>

            {otherList.length > 0 ? (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--app-muted)]">
                  {isVi ? 'Các AI khác' : 'More AIs'}
                </h3>
                <ul className="divide-y divide-[var(--app-line)] overflow-hidden rounded-lg border border-[var(--app-line)] bg-[var(--app-page)]/40">
                  {otherList.map(renderProviderRow)}
                </ul>
              </section>
            ) : null}

            <details className="rounded-lg border border-[var(--app-line)] bg-[var(--app-page)]/40">
              <summary className="cursor-pointer select-none px-3 py-2 text-[11.5px] font-medium text-[var(--app-muted)] hover:text-[var(--app-ink)]">
                {isVi ? 'Quyền truy cập & kỹ thuật kết nối' : 'Connection permissions & details'}
              </summary>
              <div className="space-y-2.5 border-t border-[var(--app-line)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--app-muted)]">{t('provider.access', locale)}</span>
                  <select
                    aria-label={t('provider.access', locale)}
                    value={inspectedProvider}
                    onChange={(event) => setAccessProvider(event.currentTarget.value as AIProvider)}
                    className="rounded-md border border-[var(--app-line)] bg-[var(--app-surface)] px-2 py-1 text-[11px] text-[var(--app-ink)]"
                  >
                    {ALL_AI_PROVIDERS.map((provider) => (
                      <option key={provider} value={provider}>
                        {AI_PROVIDERS[provider].name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="overflow-hidden rounded-md border border-[var(--app-line)]">
                  <AdapterAccessPanel id={`right-dock-access-${inspectedProvider}`} summary={accessSummary} />
                </div>
              </div>
            </details>
          </>
        ) : null}

        {activeTool === 'inspector' ? (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--app-ink)]">
                  {CHAT_MODES[activePreset.graphId].icon} {t(activePreset.displayNameKey, locale)}
                </h3>
                {activePreset.metaKey ? (
                  <span className="text-[11px] tabular-nums text-[var(--app-muted)]">
                    {t(activePreset.metaKey, locale)}
                  </span>
                ) : null}
              </div>
              <p className="text-xs leading-relaxed text-[var(--app-ink)]/90">
                {presetDesc}
              </p>
              <p className="text-[11px] leading-relaxed text-[var(--app-muted)]">
                {presetCost}
              </p>
            </section>

            <section className="space-y-2 border-t border-[var(--app-line)] pt-3.5">
              <h4 className="text-xs font-semibold text-[var(--app-ink)]">
                {isVi ? 'Luồng xử lý' : 'Execution Flow'}
              </h4>
              <p className="text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                {activePreset.id === 'free'
                  ? (isVi
                    ? 'Gửi song song tới các AI đang sẵn sàng. Lỗi ở từng AI được cô lập, không làm dừng các AI khác.'
                    : 'Parallel fan-out to sendable AIs. Provider failures remain isolated per provider.')
                  : activePreset.id === 'debate'
                    ? (isVi
                      ? 'Các AI bổ sung góp ý trước → Ủng hộ → Phản biện → Thẩm định → Tổng hợp.'
                      : 'Additional contributors first → Pro → Con → Judge → Summary.')
                    : activePreset.id === 'consult'
                      ? (isVi
                        ? 'Các AI bổ sung góp ý trước → Hai câu trả lời song song → Rà soát → Tóm tắt.'
                        : 'Additional contributors first → Parallel initial answers → Reviewer → Final.')
                      : activePreset.id === 'coding'
                        ? (isVi
                          ? 'Chuỗi 8 bước: Lập đặc tả → Rà soát đặc tả → Code V1 → Rà soát mã → Kiểm thử → Code V2 → Nghiệm thu → Hoàn thiện.'
                          : '8-step sequence: PlannerSpec → ReviewerSpec → CoderV1 → ReviewerCode → TesterCases → CoderV2 → PlannerAcceptance → CoderFinal.')
                        : activePreset.id === 'roundtable'
                          ? (isVi
                            ? '5 vòng tuần tự × từng AI được chọn; người nói sau nhận lịch sử tích lũy cùng phiên.'
                            : '5 sequential rounds × selected AIs; later turns receive accumulated same-run history.')
                          : (isVi
                            ? '12 vòng × từng AI qua 5 giai đoạn sáng tạo (thứ tự xoay vòng) + tổng hợp quyết định cuối.'
                            : '12 rounds × selected AIs across 5 creative phases with rotating speaker order + final synthesis.')}
              </p>
            </section>

            {roleModeKey ? (
              <section className="space-y-2.5 border-t border-[var(--app-line)] pt-3.5">
                <h4 className="text-xs font-semibold text-[var(--app-ink)]">
                  {t(MODE_ROLE_MODE_LABEL_KEYS[roleModeKey], locale)} — {isVi ? 'Phân vai AI' : 'Role Assignment'}
                </h4>
                <div className="space-y-2.5">
                  {MODE_ROLE_FIELDS[roleModeKey].map((role) => {
                    const currentVal = (settings.modeRoles[roleModeKey] as unknown as Record<string, AIProvider>)[role];
                    return (
                      <label key={role} className="block text-[11px] text-[var(--app-muted)]">
                        <span className="mb-1 block font-medium">{t(MODE_ROLE_LABEL_KEYS[roleModeKey][role], locale)}</span>
                        <select
                          value={currentVal}
                          disabled={!settingsLoaded || isProcessing}
                          onChange={(event) => {
                            const nextRoles = assignModeRole(
                              settings.modeRoles,
                              roleModeKey,
                              role,
                              event.target.value as AIProvider,
                            );
                            void onModeRolesChange(nextRoles);
                          }}
                          className="w-full rounded-md border border-[var(--app-line)] bg-[var(--app-page)] px-2.5 py-1.5 text-xs text-[var(--app-ink)] outline-none focus:border-[var(--app-accent)]"
                        >
                          {activeProviders.map((provider) => (
                            <option key={provider} value={provider}>
                              {AI_PROVIDERS[provider].name}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  })}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </aside>
  );
}
