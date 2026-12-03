import { useEffect, useMemo, useState } from 'react';
import { AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { DEFAULT_CONVERSATION_SESSION_TITLE, type ConversationSession } from './conversationSessions';
import { ModalDialog } from './ModalDialog';

interface SearchResultItem {
  session: ConversationSession;
  sessionTitle: string;
  messageId?: string;
  authorLabel?: string;
  snippet: string;
}

export function GlobalSearchDialog({
  open,
  sessions,
  disabled,
  defaultSessionTitle,
  onClose,
  onSelect,
}: {
  open: boolean;
  sessions: readonly ConversationSession[];
  disabled: boolean;
  defaultSessionTitle: string;
  onClose: () => void;
  onSelect: (session: ConversationSession, messageId?: string) => void;
}) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const normalized = query.trim().toLocaleLowerCase(locale);
    const items: SearchResultItem[] = [];
    for (const session of sessions) {
      const sessionTitle = session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? defaultSessionTitle : session.title;
      if (!normalized || sessionTitle.toLocaleLowerCase(locale).includes(normalized)) {
        const preview = session.messages[session.messages.length - 1]?.content ?? '';
        items.push({
          session,
          sessionTitle,
          snippet: preview.slice(0, 140) || (locale === 'vi' ? 'Phiên làm việc trống' : 'Empty session'),
        });
      }
      for (const message of session.messages) {
        if (!normalized) continue;
        if (message.content.toLocaleLowerCase(locale).includes(normalized)) {
          const authorLabel =
            message.role === 'user'
              ? locale === 'vi'
                ? 'Bạn'
                : 'You'
              : message.provider && message.provider in AI_PROVIDERS
                ? AI_PROVIDERS[message.provider as AIProvider].name
                : 'AI';
          items.push({
            session,
            sessionTitle,
            messageId: message.id,
            authorLabel,
            snippet: message.content.slice(0, 160),
          });
        }
      }
    }
    return items.slice(0, 40);
  }, [defaultSessionTitle, locale, query, sessions]);

  if (!open) return null;

  return (
    <ModalDialog
      titleId="global-search-title"
      descriptionId="global-search-description"
      onEscape={onClose}
      onBackdrop={onClose}
      panelClassName="ai-sister-search-dialog max-h-[85vh] w-full max-w-xl overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-950"
    >
      <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h2 id="global-search-title" className="sr-only">
          {t('search.placeholder')}
        </h2>
        <p id="global-search-description" className="sr-only">
          {t('search.placeholder')}
        </p>
        <div className="flex items-center gap-2">
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={t('search.placeholder')}
            className="w-full rounded border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <button
            type="button"
            className="ai-sister-header-control shrink-0"
            onClick={onClose}
          >
            {t('settings.close')}
          </button>
        </div>
      </div>
      <ol className="max-h-[60vh] divide-y divide-zinc-200 overflow-auto px-3 dark:divide-zinc-800">
        {results.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {t('conversation.filterNoResults')}
          </li>
        ) : (
          results.map((item, index) => (
            <li key={`${item.session.id}-${item.messageId ?? 'session'}-${index}`}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(item.session, item.messageId)}
                className="w-full px-3 py-2.5 text-left transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="truncate">{item.sessionTitle}</span>
                  {item.authorLabel ? (
                    <span className="shrink-0 text-[11px] font-normal text-sky-400">{item.authorLabel}</span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{item.snippet}</p>
              </button>
            </li>
          ))
        )}
      </ol>
    </ModalDialog>
  );
}
