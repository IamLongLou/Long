import { AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider, BridgeMessage, ProviderState } from '../../shared/types';
import { onBridgeMessage } from '../bridge/bus';
import type { AdapterNotice } from '../ui/reportBroken';

export interface StoredSnapshotInfo {
  id: string;
  graphId?: string;
  createdAt?: string;
  completedAt?: string;
}

export interface NavBlockedPayload {
  provider: string;
  host: string;
}

const SNAPSHOT_ID_RE = /^[A-Za-z0-9._-]{1,80}$/;

function safeSnapshotId(snapshotId: string): string {
  if (!SNAPSHOT_ID_RE.test(snapshotId) || snapshotId === '.' || snapshotId === '..') {
    throw new Error('Invalid snapshot id');
  }
  return snapshotId;
}

const SETTINGS_STORAGE_KEY = 'mac_web_preview_settings_v1';
const SNAPSHOT_STORAGE_KEY = 'mac_web_preview_snapshots_v1';
const CHECKPOINT_STORAGE_KEY = 'mac_web_preview_checkpoint_v1';

const connectionListeners = new Set<(state: ProviderState) => void>();
const adapterNoticeListeners = new Set<(notice: AdapterNotice) => void>();
const navBlockedListeners = new Set<(payload: NavBlockedPayload) => void>();
const titleListeners = new Set<(message: BridgeMessage) => void>();

const providerStates = new Map<AIProvider, ProviderState>(
  (Object.keys(AI_PROVIDERS) as AIProvider[]).map((provider) => [
    provider,
    {
      provider,
      webview: 'none',
      dom: 'unknown',
      login: 'unknown',
      thinking: false,
      lastStatusAt: 0,
      bridge: 'ok',
      adapter: 'ok',
    },
  ]),
);

function emitConnectionUpdate(state: ProviderState): void {
  providerStates.set(state.provider, state);
  for (const listener of [...connectionListeners]) {
    listener(state);
  }
}

function makeReadyState(provider: AIProvider): ProviderState {
  const prev = providerStates.get(provider);
  const next: ProviderState = {
    provider,
    webview: 'loaded',
    dom: 'ready',
    login: prev?.login === 'logged_in' ? 'logged_in' : 'logged_out',
    thinking: false,
    lastStatusAt: Date.now(),
    bridge: 'ok',
    adapter: 'ok',
  };
  emitConnectionUpdate(next);
  return next;
}

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or storage restriction errors in web preview.
  }
}

function readSnapshotsMap(): Record<string, string> {
  return readStorageJson<Record<string, string>>(SNAPSHOT_STORAGE_KEY, {});
}

function writeSnapshotsMap(next: Record<string, string>): void {
  writeStorageJson(SNAPSHOT_STORAGE_KEY, next);
}

export const host = {
  app: {
    version: async (): Promise<string> => '1.9.8-web',
    openExternal: async (_url: string): Promise<void> => {
      // External browser opening is disabled in embedded iframe preview.
    },
  },
  onNavBlocked: async (handler: (payload: NavBlockedPayload) => void): Promise<() => void> => {
    navBlockedListeners.add(handler);
    return () => {
      navBlockedListeners.delete(handler);
    };
  },
  provider: {
    open: async (provider: AIProvider, _bounds: DOMRectReadOnly): Promise<ProviderState> => {
      return makeReadyState(provider);
    },
    close: async (provider: AIProvider): Promise<void> => {
      const next: ProviderState = {
        provider,
        webview: 'none',
        dom: 'unknown',
        login: 'unknown',
        thinking: false,
        lastStatusAt: Date.now(),
        bridge: 'ok',
        adapter: 'ok',
      };
      emitConnectionUpdate(next);
    },
    show: async (provider: AIProvider, _focus = false): Promise<void> => {
      if (providerStates.get(provider)?.webview === 'none') {
        makeReadyState(provider);
      }
    },
    hide: async (_provider: AIProvider): Promise<void> => {},
    park: async (provider: AIProvider, _bounds: DOMRectReadOnly): Promise<void> => {
      if (providerStates.get(provider)?.webview === 'none') {
        makeReadyState(provider);
      }
    },
    eval: async (_provider: AIProvider, _js: string): Promise<void> => {},
    evalWithCallback: async (_provider: AIProvider, _js: string): Promise<string> => '[]',
    send: async (_provider: AIProvider, _text: string): Promise<void> => {},
    fill: async (_provider: AIProvider, _text: string): Promise<void> => {},
    stop: async (_provider: AIProvider): Promise<void> => {},
    openLogin: async (provider: AIProvider): Promise<void> => {
      makeReadyState(provider);
    },
    openLoginExternal: async (provider: AIProvider): Promise<void> => {
      makeReadyState(provider);
    },
    reload: async (provider: AIProvider): Promise<void> => {
      makeReadyState(provider);
    },
    reconnect: async (provider: AIProvider): Promise<void> => {
      makeReadyState(provider);
    },
    newSession: async (provider: AIProvider): Promise<void> => {
      makeReadyState(provider);
    },
  },
  adapter: {
    push: async (_provider: AIProvider, _cfg: unknown): Promise<void> => {},
    reportBroken: async (provider: AIProvider): Promise<string> =>
      JSON.stringify({
        provider,
        displayName: provider,
        adapterVersion: 1,
        appVersion: '1.9.8-web',
        path: '/web-preview',
        pageContext: 'unknown',
        composerHasText: false,
        fields: [],
        candidates: [],
      }),
    openIssue: async (_provider: AIProvider, _body: string): Promise<void> => {},
    onNotice: async (handler: (notice: AdapterNotice) => void): Promise<() => void> => {
      adapterNoticeListeners.add(handler);
      return () => {
        adapterNoticeListeners.delete(handler);
      };
    },
  },
  connections: {
    get: async (): Promise<ProviderState[]> => Array.from(providerStates.values()),
    onUpdate: async (handler: (state: ProviderState) => void): Promise<() => void> => {
      connectionListeners.add(handler);
      return () => {
        connectionListeners.delete(handler);
      };
    },
  },
  layout: {
    setBounds: async (_provider: AIProvider, _rect: DOMRectReadOnly): Promise<void> => {},
  },
  bridge: {
    subscribeTitle: async (handler: (message: BridgeMessage) => void): Promise<() => void> => {
      titleListeners.add(handler);
      return () => {
        titleListeners.delete(handler);
      };
    },
    subscribe: async (handler: (message: BridgeMessage) => void): Promise<() => void> =>
      Promise.resolve(onBridgeMessage(handler)),
    onMessage: async (handler: (message: BridgeMessage) => void): Promise<() => void> =>
      onBridgeMessage(handler),
  },
  dev: {
    log: async (_message: string): Promise<void> => {},
  },
  settings: {
    get: async (): Promise<unknown> => readStorageJson<unknown>(SETTINGS_STORAGE_KEY, null),
    set: async (settings: unknown): Promise<void> => {
      writeStorageJson(SETTINGS_STORAGE_KEY, settings);
    },
  },
  snapshot: {
    save: async (snapshotId: string, snapshotJson: string): Promise<void> => {
      const id = safeSnapshotId(snapshotId);
      const map = readSnapshotsMap();
      map[id] = snapshotJson;
      writeSnapshotsMap(map);
    },
    list: async (): Promise<StoredSnapshotInfo[]> => {
      const map = readSnapshotsMap();
      return Object.entries(map).map(([id, raw]) => {
        try {
          const parsed = JSON.parse(raw) as { graphId?: string; createdAt?: string; completedAt?: string };
          return {
            id,
            graphId: parsed.graphId,
            createdAt: parsed.createdAt,
            completedAt: parsed.completedAt,
          };
        } catch {
          return { id };
        }
      });
    },
    load: async (snapshotId: string): Promise<string | null> => {
      const id = safeSnapshotId(snapshotId);
      const map = readSnapshotsMap();
      return map[id] ?? null;
    },
    delete: async (snapshotId: string): Promise<void> => {
      const id = safeSnapshotId(snapshotId);
      const map = readSnapshotsMap();
      delete map[id];
      writeSnapshotsMap(map);
    },
  },
  sessionCheckpoint: {
    save: async (json: string): Promise<void> => {
      try {
        globalThis.localStorage?.setItem(CHECKPOINT_STORAGE_KEY, json);
      } catch {
        // Ignore storage errors in web preview.
      }
    },
    load: async (): Promise<string | null> => {
      try {
        return globalThis.localStorage?.getItem(CHECKPOINT_STORAGE_KEY) ?? null;
      } catch {
        return null;
      }
    },
    clear: async (): Promise<void> => {
      try {
        globalThis.localStorage?.removeItem(CHECKPOINT_STORAGE_KEY);
      } catch {
        // Ignore storage errors in web preview.
      }
    },
  },
  share: {
    exportMarkdown: async (suggestedName: string, content: string): Promise<string | null> => {
      try {
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = suggestedName.endsWith('.md') ? suggestedName : `${suggestedName}.md`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return a.download;
      } catch {
        return null;
      }
    },
  },
};
