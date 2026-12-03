import { useEffect, useState } from 'react';
import { DEFAULT_CONVERSATION_SESSION_TITLE, type ConversationSession } from './conversationSessions';

export interface ConversationSidebarLabels {
  toggle: string;
  newConversation: string;
  history: string;
  empty: string;
  deleteConversation: string;
  confirmDeleteConversation: string;
  renameConversation: string;
  saveName: string;
  cancelRename: string;
  defaultTitle?: string;
}

export function ConversationSidebar({
  collapsed,
  sessions,
  activeSessionId,
  disabled,
  labels,
  locale,
  onToggle,
  onNewConversation,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onSwitchSession,
}: {
  collapsed: boolean;
  sessions: readonly ConversationSession[];
  activeSessionId: string;
  disabled: boolean;
  labels: ConversationSidebarLabels;
  locale: string;
  onToggle: () => void;
  onNewConversation: () => void;
  onSelectSession: (session: ConversationSession) => void;
  onDeleteSession: (session: ConversationSession) => void;
  onRenameSession: (session: ConversationSession, title: string) => void;
  onSwitchSession?: () => void;
}) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | undefined>();
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>();
  const [editingTitle, setEditingTitle] = useState('');
  const activeSession = sessions.find((session) => session.id === activeSessionId);
  const isVi = locale === 'vi';

  useEffect(() => {
    if (
      pendingDeleteId &&
      (collapsed || disabled || !sessions.some((session) => session.id === pendingDeleteId))
    ) {
      setPendingDeleteId(undefined);
    }
    if (editingSessionId && (collapsed || disabled || !sessions.some((session) => session.id === editingSessionId))) {
      setEditingSessionId(undefined);
      setEditingTitle('');
    }
  }, [collapsed, disabled, editingSessionId, pendingDeleteId, sessions]);

  if (collapsed) return null;

  return (
    <nav
      aria-label={labels.history}
      className="ai-sister-session-sidebar workbench-left-dock flex h-full w-[240px] min-h-0 shrink-0 flex-col border-r border-[var(--app-line)] bg-[var(--app-surface)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--app-line)] px-3 py-2">
        <h2 className="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--app-ink)]">
          {isVi ? 'Phiên làm việc' : 'Sessions'}
        </h2>
        <button
          type="button"
          className="workbench-icon-btn"
          aria-label={labels.toggle}
          title={labels.toggle}
          onClick={onToggle}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m14.5 7-5 5 5 5" />
          </svg>
        </button>
      </div>

      <div className="px-2.5 pt-2.5 pb-1.5">
        <button
          type="button"
          className="ai-sister-new-chat flex w-full items-center justify-center gap-1.5 rounded border border-[color-mix(in_srgb,var(--app-accent)_45%,var(--app-line))] bg-[color-mix(in_srgb,var(--app-accent)_16%,var(--app-soft))] px-2.5 py-1.5 text-xs font-semibold text-[var(--app-ink)] hover:border-[var(--app-accent)] disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onNewConversation}
          disabled={disabled}
          aria-label={labels.newConversation}
          title={labels.newConversation}
        >
          <span className="text-sm leading-none" aria-hidden="true">+</span>
          <span className="min-w-0 truncate">{labels.newConversation}</span>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 pt-2 pb-1">
          <h3 className="text-[11px] font-medium text-[var(--app-muted)]">
            {labels.history}
          </h3>
          <span className="text-[11px] tabular-nums text-[var(--app-muted)]">{sessions.length}</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {sessions.length === 0 ? (
            <div className="px-2 py-3 text-xs text-[var(--app-muted)]">{labels.empty}</div>
          ) : (
            <ol className="space-y-1">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-stretch gap-1">
                  {editingSessionId === session.id ? (
                    <form
                      className="min-w-0 flex-1 space-y-1 rounded border border-[var(--app-accent)] bg-[var(--app-page)] p-1.5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const title = editingTitle.trim().slice(0, 120);
                        if (title) onRenameSession(session, title);
                        setEditingSessionId(undefined);
                      }}
                    >
                      <input
                        autoFocus
                        maxLength={120}
                        value={editingTitle}
                        onChange={(event) => setEditingTitle(event.currentTarget.value)}
                        aria-label={labels.renameConversation}
                        className="min-h-7 w-full min-w-0 rounded border border-[var(--app-line)] bg-[var(--app-surface)] px-2 text-xs text-[var(--app-ink)]"
                      />
                      <div className="flex justify-end gap-1">
                        <button type="button" className="rounded px-1.5 py-0.5 text-[11px] text-[var(--app-muted)] hover:text-[var(--app-ink)]" onClick={() => setEditingSessionId(undefined)}>
                          {labels.cancelRename}
                        </button>
                        <button type="submit" disabled={!editingTitle.trim()} className="rounded bg-[var(--app-accent)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--app-page)] disabled:opacity-50">
                          {labels.saveName}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        session.id === activeSessionId
                          ? 'border-[color-mix(in_srgb,var(--app-accent)_45%,var(--app-line))] bg-[color-mix(in_srgb,var(--app-accent)_10%,var(--app-soft))] text-[var(--app-ink)]'
                          : 'border-transparent text-[var(--app-muted)] hover:border-[var(--app-line)] hover:text-[var(--app-ink)]'
                      }`}
                      onClick={() => onSelectSession(session)}
                      disabled={disabled}
                      aria-current={session.id === activeSessionId ? 'page' : undefined}
                    >
                      <span id={`session-${session.id}`} tabIndex={-1} className="block truncate text-xs font-medium text-[var(--app-ink)]">
                        {session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? labels.defaultTitle ?? labels.newConversation : session.title}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] tabular-nums text-[var(--app-muted)]">
                        {new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(session.updatedAt)}
                      </span>
                    </button>
                  )}
                  {editingSessionId === session.id ? null : (
                    <button
                      type="button"
                      className="shrink-0 rounded-md px-1 text-[var(--app-muted)] hover:text-[var(--app-ink)] disabled:opacity-50"
                      onClick={() => { setEditingTitle(session.title); setEditingSessionId(session.id); setPendingDeleteId(undefined); }}
                      disabled={disabled}
                      aria-label={labels.renameConversation}
                      title={labels.renameConversation}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11.2 2.8a1.4 1.4 0 0 1 2 2L5.5 12.5 2.5 13.5l1-3Z" />
                      </svg>
                    </button>
                  )}
                  {pendingDeleteId === session.id ? (
                    <button
                      type="button"
                      className="shrink-0 rounded border border-red-400/60 px-1.5 text-[11px] font-medium text-red-400 hover:bg-red-950/50 disabled:opacity-50"
                      onClick={() => {
                        setPendingDeleteId(undefined);
                        onDeleteSession(session);
                      }}
                      onBlur={() => setPendingDeleteId(undefined)}
                      disabled={disabled}
                      aria-label={labels.confirmDeleteConversation}
                      title={labels.confirmDeleteConversation}
                      autoFocus
                    >
                      {labels.confirmDeleteConversation}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="shrink-0 rounded-md px-1 text-[var(--app-muted)] hover:text-red-400 disabled:opacity-50"
                      onClick={() => setPendingDeleteId(session.id)}
                      disabled={disabled}
                      aria-label={labels.deleteConversation}
                      title={labels.deleteConversation}
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                      </svg>
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        {activeSession ? (
          <div className="shrink-0 border-t border-[var(--app-line)] px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--app-muted)]">
              <button
                type="button"
                className="hover:text-[var(--app-ink)] disabled:opacity-50"
                disabled={disabled}
                onClick={() => onSwitchSession ? onSwitchSession() : document.getElementById(`session-${activeSessionId}`)?.focus()}
              >
                {isVi ? 'Chuyển phiên' : 'Switch'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="hover:text-[var(--app-ink)] disabled:opacity-50"
                disabled={disabled}
                onClick={() => {
                  setEditingTitle(activeSession.title === DEFAULT_CONVERSATION_SESSION_TITLE ? labels.defaultTitle ?? labels.newConversation : activeSession.title);
                  setEditingSessionId(activeSession.id);
                  setPendingDeleteId(undefined);
                }}
              >
                {isVi ? 'Đổi tên' : 'Rename'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="hover:text-red-400 disabled:opacity-50"
                disabled={disabled}
                onClick={() => setPendingDeleteId(activeSession.id)}
              >
                {isVi ? 'Xóa' : 'Delete'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
