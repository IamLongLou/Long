import type { AIProvider } from '../../shared/types';
import {
  AI_PROVIDERS,
  ALL_AI_PROVIDERS,
  DEFAULT_ENABLED_PROVIDERS,
  DEFAULT_STANDBY_PROVIDER,
} from '../../shared/constants';
import { DEFAULT_COLUMN_WIDTHS, type ColumnWidths, clampColumnWidths } from './dockLayout';
import { DEFAULT_FOCUS_PANE_WIDTH, clampFocusPaneWidth } from './focusLayout';
import {
  DEFAULT_SLOT_ASSIGNMENT,
  SLOT_IDS,
  type SlotAssignment,
  normalizeSlotAssignment,
} from './slotAssignment';
import {
  keepModeRolesWithinProviders,
  replaceModeRoleProvider,
  type ModeRoleAssignments,
  migrateLegacyModeRoleAssignments,
  normalizeModeRoleAssignments,
} from './modeRoleAssignment';
import { isSnapshotRedactionTier, type SnapshotRedactionTier } from '../workflow/snapshot/types';
import { defaultPresentation, normalizePresentation, type PresentationByProvider } from './presentation';
import {
  normalizeLanguageSetting,
  normalizeResponseLanguageSetting,
  type LanguageSetting,
  type ResponseLanguageSetting,
} from '../i18n/resolve';

export interface AppSettings {
  settingsSchemaVersion: number;
  language: LanguageSetting;
  responseLanguage: ResponseLanguageSetting;
  theme: 'light' | 'dark' | 'ai-sister';
  fontSize: number;
  layoutMode: 'focus';
  focusPaneWidth: number;
  columnWidths: ColumnWidths;
  slotAssignment: SlotAssignment;
  modeRoles: ModeRoleAssignments;
  enabledProviders: AIProvider[];
  standbyProvider: AIProvider;
  openProviders: AIProvider[];
  adapterBaseUrl: string;
  updaterChannel: string;
  portable: boolean;
  telemetry: 'none';
  snapshotPersistence: boolean;
  snapshotRedactionTier: SnapshotRedactionTier;
  presentation: PresentationByProvider;
}

const PROVIDERS = Object.keys(AI_PROVIDERS) as AIProvider[];
export const SETTINGS_SCHEMA_VERSION = 3;
const LEGACY_MODE_ROLE_MIGRATION_VERSION = 1;

export function activeProvidersForStandby(
  standbyProvider: AIProvider,
  enabledProviders: readonly AIProvider[] = DEFAULT_ENABLED_PROVIDERS,
): AIProvider[] {
  return ALL_AI_PROVIDERS.filter((provider) => enabledProviders.includes(provider) && provider !== standbyProvider);
}

export function settingsWithStandbyProvider(settings: AppSettings, standbyProvider: AIProvider): AppSettings {
  if (standbyProvider === settings.standbyProvider || !settings.enabledProviders.includes(standbyProvider)) return settings;

  const previousStandbyProvider = settings.standbyProvider;
  return normalizeSettings({
    ...settings,
    standbyProvider,
    modeRoles: replaceModeRoleProvider(settings.modeRoles, standbyProvider, previousStandbyProvider),
    openProviders: settings.openProviders.filter((provider) => provider !== standbyProvider),
    presentation: {
      ...settings.presentation,
      [previousStandbyProvider]: 'side',
      [standbyProvider]: 'chip',
    },
  });
}

export function settingsWithEnabledProvider(settings: AppSettings, provider: AIProvider, enabled: boolean): AppSettings {
  if (settings.enabledProviders.includes(provider) === enabled) return settings;

  const enabledProviders = enabled
    ? [...settings.enabledProviders, provider]
    : settings.enabledProviders.filter((candidate) => candidate !== provider);
  if (!enabled && enabledProviders.length < 2) return settings;

  const previousStandbyProvider = settings.standbyProvider;
  const standbyProvider = !enabled && provider === previousStandbyProvider
    ? enabledProviders[0]
    : previousStandbyProvider;
  const modeRoles = standbyProvider === previousStandbyProvider
    ? settings.modeRoles
    : replaceModeRoleProvider(settings.modeRoles, standbyProvider, previousStandbyProvider);
  const presentation = { ...settings.presentation, [provider]: enabled ? 'side' : 'chip' };
  if (standbyProvider !== previousStandbyProvider) {
    presentation[previousStandbyProvider] = enabledProviders.includes(previousStandbyProvider) ? 'side' : 'chip';
    presentation[standbyProvider] = 'chip';
  }

  return normalizeSettings({
    ...settings,
    enabledProviders,
    standbyProvider,
    modeRoles,
    openProviders: settings.openProviders.filter((candidate) => enabledProviders.includes(candidate) && candidate !== standbyProvider),
    presentation,
  });
}

export function reconcileEnabledTargets(
  currentTargets: readonly AIProvider[],
  previousEnabledProviders: readonly AIProvider[],
  nextEnabledProviders: readonly AIProvider[],
  previousStandbyProvider: AIProvider,
  nextStandbyProvider: AIProvider,
  userTouched: boolean,
): AIProvider[] {
  const activeProviders = activeProvidersForStandby(nextStandbyProvider, nextEnabledProviders);
  if (!userTouched) return activeProviders;

  const nextTargets = currentTargets
    .map((provider) => provider === nextStandbyProvider ? previousStandbyProvider : provider)
    .filter((provider) => activeProviders.includes(provider));
  const newlyEnabled = nextEnabledProviders.filter(
    (provider) => !previousEnabledProviders.includes(provider) && activeProviders.includes(provider),
  );
  return Array.from(new Set([...nextTargets, ...newlyEnabled]));
}

export function normalizeEnabledProviders(value: unknown, standbyProvider: AIProvider): AIProvider[] {
  const requested = Array.isArray(value)
    ? new Set(value.filter((provider): provider is AIProvider => typeof provider === 'string' && PROVIDERS.includes(provider as AIProvider)))
    : new Set<AIProvider>(DEFAULT_ENABLED_PROVIDERS);
  requested.add(standbyProvider);
  for (const provider of DEFAULT_ENABLED_PROVIDERS) {
    if (requested.size >= 2) break;
    requested.add(provider);
  }
  for (const provider of ALL_AI_PROVIDERS) {
    if (requested.size >= 2) break;
    requested.add(provider);
  }
  return ALL_AI_PROVIDERS.filter((provider) => requested.has(provider));
}

export function normalizeStandbyProvider(value: unknown): AIProvider {
  return typeof value === 'string' && PROVIDERS.includes(value as AIProvider)
    ? (value as AIProvider)
    : DEFAULT_STANDBY_PROVIDER;
}

export function defaultSettings(): AppSettings {
  return {
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
    language: 'vi',
    responseLanguage: 'auto',
    theme: 'dark',
    fontSize: DEFAULT_FONT_SIZE,
    layoutMode: 'focus',
    focusPaneWidth: DEFAULT_FOCUS_PANE_WIDTH,
    columnWidths: { ...DEFAULT_COLUMN_WIDTHS },
    slotAssignment: { ...DEFAULT_SLOT_ASSIGNMENT },
    modeRoles: normalizeModeRoleAssignments(undefined),
    enabledProviders: [...DEFAULT_ENABLED_PROVIDERS],
    standbyProvider: DEFAULT_STANDBY_PROVIDER,
    openProviders: [],
    adapterBaseUrl: '',
    updaterChannel: 'stable',
    portable: false,
    telemetry: 'none',
    snapshotPersistence: false,
    snapshotRedactionTier: 'metadata-only',
    presentation: defaultPresentation(),
  };
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function providerList(value: unknown): AIProvider[] {
  if (!Array.isArray(value)) return [];
  return value.filter((provider): provider is AIProvider => PROVIDERS.includes(provider));
}

function snapshotRedactionTier(value: unknown, fallback: SnapshotRedactionTier): SnapshotRedactionTier {
  return isSnapshotRedactionTier(value) ? value : fallback;
}

function theme(value: unknown, fallback: AppSettings['theme']): AppSettings['theme'] {
  return value === 'light' || value === 'dark' || value === 'ai-sister' ? value : fallback;
}

export const DEFAULT_FONT_SIZE = 16;
// 下限 10px，避免 UI 縮到無法操作；依需求不限制上限。
export const MIN_FONT_SIZE = 10;

function fontSize(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= MIN_FONT_SIZE ? value : DEFAULT_FONT_SIZE;
}

function columnWidths(value: unknown, fallback: ColumnWidths): ColumnWidths {
  if (!value || typeof value !== 'object') return { ...fallback };
  const input = value as Partial<Record<keyof ColumnWidths, unknown>>;
  return clampColumnWidths(
    {
      left: typeof input.left === 'number' ? input.left : fallback.left,
      right: typeof input.right === 'number' ? input.right : fallback.right,
    },
    1400,
  );
}

function legacyFocusPaneWidth(value: unknown): number | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const input = value as Partial<Record<keyof ColumnWidths, unknown>>;
  return typeof input.left === 'number' ? input.left : undefined;
}

function focusPaneWidth(value: unknown, legacyColumnWidths: unknown, fallback: number): number {
  const candidate = typeof value === 'number' ? value : legacyFocusPaneWidth(legacyColumnWidths) ?? fallback;
  return clampFocusPaneWidth(candidate, 1400);
}

export function normalizeSettings(value: unknown): AppSettings {
  const defaults = defaultSettings();
  if (!value || typeof value !== 'object') return defaults;
  const input = value as Partial<Record<keyof AppSettings, unknown>>;
  const normalizedColumnWidths = columnWidths(input.columnWidths, defaults.columnWidths);
  const storedSchemaVersion =
    typeof input.settingsSchemaVersion === 'number' &&
    Number.isInteger(input.settingsSchemaVersion) &&
    input.settingsSchemaVersion >= 0
      ? input.settingsSchemaVersion
      : 0;
  const normalizedStandbyProvider =
    storedSchemaVersion < SETTINGS_SCHEMA_VERSION &&
    input.enabledProviders === undefined &&
    input.standbyProvider === 'meta'
      ? DEFAULT_STANDBY_PROVIDER
      : normalizeStandbyProvider(input.standbyProvider);
  const enabledProviders = normalizeEnabledProviders(input.enabledProviders, normalizedStandbyProvider);
  const activeProviders = activeProvidersForStandby(normalizedStandbyProvider, enabledProviders);
  const normalizedModeRoles =
    storedSchemaVersion < LEGACY_MODE_ROLE_MIGRATION_VERSION
      ? migrateLegacyModeRoleAssignments(input.modeRoles, defaults.modeRoles)
      : normalizeModeRoleAssignments(input.modeRoles, defaults.modeRoles);
  const standbyPresentation = Object.fromEntries(
    PROVIDERS.map((provider) => [provider, activeProviders.includes(provider) ? 'side' : 'chip']),
  ) as PresentationByProvider;
  const presentationInput = input.presentation && typeof input.presentation === 'object'
    ? {
        ...(input.presentation as Record<string, unknown>),
        ...Object.fromEntries(PROVIDERS.filter((provider) => !activeProviders.includes(provider)).map((provider) => [provider, 'chip'])),
      }
    : input.presentation;
  const normalizedPresentation = normalizePresentation(presentationInput, standbyPresentation);

  return {
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
    language: normalizeLanguageSetting(input.language),
    responseLanguage: normalizeResponseLanguageSetting(input.responseLanguage),
    theme: theme(input.theme, defaults.theme),
    fontSize: fontSize(input.fontSize),
    layoutMode: 'focus',
    focusPaneWidth: focusPaneWidth(input.focusPaneWidth, input.columnWidths, defaults.focusPaneWidth),
    columnWidths: normalizedColumnWidths,
    slotAssignment: normalizeSlotAssignment(input.slotAssignment, defaults.slotAssignment),
    modeRoles: keepModeRolesWithinProviders(normalizedModeRoles, activeProviders),
    enabledProviders,
    standbyProvider: normalizedStandbyProvider,
    openProviders: Array.from(new Set(providerList(input.openProviders))).filter((provider) => activeProviders.includes(provider)),
    adapterBaseUrl: stringValue(input.adapterBaseUrl, defaults.adapterBaseUrl),
    updaterChannel: stringValue(input.updaterChannel, defaults.updaterChannel),
    portable: input.portable === true,
    telemetry: 'none',
    snapshotPersistence: input.snapshotPersistence === true,
    snapshotRedactionTier: snapshotRedactionTier(input.snapshotRedactionTier, defaults.snapshotRedactionTier),
    presentation: normalizedPresentation,
  };
}

export function mergeSettings(loaded: unknown, patch: Partial<AppSettings>): AppSettings {
  return normalizeSettings({
    ...normalizeSettings(loaded),
    ...patch,
    settingsSchemaVersion: SETTINGS_SCHEMA_VERSION,
  });
}

export function slotProviders(assignment: SlotAssignment, side: 'left' | 'right'): AIProvider[] {
  const slots = side === 'left' ? SLOT_IDS.slice(0, 2) : SLOT_IDS.slice(2);
  return slots.map((slot) => assignment[slot]);
}
