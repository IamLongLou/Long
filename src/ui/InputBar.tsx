import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  attachmentChipName,
  attachmentChipSize,
  beginAttachmentBatch,
  hasReadingAttachment,
  readAttachmentJobs,
  readyAttachmentFiles,
  removeAttachment,
  removeReadingAttachmentIds,
  settleAttachmentReadResults,
  type AttachmentChip,
} from './fileAttachments';
import { filesFromDataTransfer, isOsFileDrag, markFileDragCopy, preventFileDragDefaults } from './fileDrop';
import { formatInsertedFilesPrompt, TEXT_FILE_EXTENSIONS, type FileLike } from './fileInsert';
import type { Locale } from '../i18n/resolve';
import { t } from '../i18n/t';

export function InputBar({
  onSend,
  onCancel,
  disabled,
  sendBlocked = false,
  blockedMessage,
  isProcessing,
  locale = 'en',
}: {
  onSend: (text: string) => boolean | void | Promise<boolean | void>;
  onCancel: () => void;
  disabled: boolean;
  sendBlocked?: boolean;
  blockedMessage?: string;
  isProcessing: boolean;
  locale?: Locale;
}) {
  const [text, setText] = useState('');
  const [attachmentChips, setAttachmentChips] = useState<AttachmentChip[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | undefined>();
  const [dropActive, setDropActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const attachmentChipsRef = useRef<AttachmentChip[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const batchGeneration = useRef(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 128)}px`;
  }, [text]);

  const commitAttachmentChips = (chips: AttachmentChip[]) => {
    attachmentChipsRef.current = chips;
    setAttachmentChips(chips);
  };

  const canAddFilesFromRef = () => !disabled && !isProcessing && !submittingRef.current && !hasReadingAttachment(attachmentChipsRef.current);

  const addAttachmentFiles = async (files: readonly FileLike[]) => {
    if (files.length === 0) return;
    if (!canAddFilesFromRef()) return;

    const generation = (batchGeneration.current += 1);
    setAttachmentError(undefined);

    const begun = beginAttachmentBatch(attachmentChipsRef.current, files, undefined, locale);
    commitAttachmentChips(begun.chips);
    if (begun.error) setAttachmentError(begun.error.message);
    if (begun.jobs.length === 0) return;

    const results = await readAttachmentJobs(begun.jobs, locale);
    if (generation !== batchGeneration.current) {
      commitAttachmentChips(removeReadingAttachmentIds(attachmentChipsRef.current, begun.jobs.map((job) => job.id)));
      return;
    }

    const settled = settleAttachmentReadResults(attachmentChipsRef.current, results, locale);
    commitAttachmentChips(settled.chips);
    if (settled.error) setAttachmentError(settled.error.message);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    await addAttachmentFiles(files);
  };

  const clearAttachments = () => {
    batchGeneration.current += 1;
    commitAttachmentChips([]);
    setAttachmentError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachmentChip = (id: string) => {
    commitAttachmentChips(removeAttachment(attachmentChipsRef.current, id));
    setAttachmentError(undefined);
  };

  const isReadingFile = hasReadingAttachment(attachmentChips);
  const readyFiles = readyAttachmentFiles(attachmentChips);
  const hasReadyAttachments = readyFiles.length > 0;
  const canAddFiles = !disabled && !isProcessing && !isSubmitting && !isReadingFile;

  const submit = async () => {
    const trimmed = text.trim();
    if ((!trimmed && !hasReadyAttachments) || disabled || sendBlocked || isProcessing || isReadingFile || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setAttachmentError(undefined);
    try {
      const decision = onSend(hasReadyAttachments ? formatInsertedFilesPrompt(readyFiles, trimmed) : trimmed);
      const accepted = decision instanceof Promise ? await decision : decision;
      if (accepted !== false) {
        setText('');
        clearAttachments();
      }
    } catch {
      setAttachmentError(t('input.sendFailed', locale));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    setDropActive(canAcceptFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    if (!canAcceptFiles) setDropActive(false);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    preventFileDragDefaults(event);
    if (dragLeaveStayedInside(event.currentTarget, event.relatedTarget)) return;
    setDropActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    setDropActive(false);
    if (!canAcceptFiles) return;
    void addAttachmentFiles(filesFromDataTransfer(event.dataTransfer));
  };

  const placeholder = isProcessing
    ? t('input.workflowRunning', locale)
    : disabled
      ? t('input.connectProvider', locale)
      : sendBlocked
        ? blockedMessage ?? t('input.connectProvider', locale)
        : t('input.messagePlaceholder', locale);
  const sendDisabled = disabled || sendBlocked || isProcessing || isSubmitting || isReadingFile || (!text.trim() && !hasReadyAttachments);
  const insertDisabled = disabled || isProcessing || isSubmitting || isReadingFile;
  const showDropActive = dropActive && canAddFiles;

  return (
    <div
      className={`space-y-2 rounded-xl border p-2 transition-colors ${
        showDropActive
          ? 'border-emerald-400/70 bg-emerald-950/20'
          : 'border-[var(--app-line)] bg-[var(--app-page)] focus-within:border-[color-mix(in_srgb,var(--app-accent)_50%,var(--app-line))]'
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          className="min-h-10 flex-1 resize-none border-0 bg-transparent px-2 py-1.5 text-[13px] leading-relaxed text-[var(--app-ink)] placeholder:text-[var(--app-muted)]/75 outline-none disabled:opacity-50"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder={placeholder}
          aria-label={t('input.messagePlaceholder', locale)}
          disabled={disabled || isSubmitting}
          rows={2}
        />
        <input
          ref={fileInputRef}
          className="hidden"
          type="file"
          accept={TEXT_FILE_EXTENSIONS.join(',')}
          multiple
          onChange={handleFileChange}
        />
        <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--app-line)] bg-[var(--app-soft)] px-2.5 text-xs font-medium text-[var(--app-muted)] transition-colors hover:text-[var(--app-ink)] disabled:cursor-not-allowed disabled:opacity-45"
            onClick={() => fileInputRef.current?.click()}
            disabled={insertDisabled}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11.5 5.5 6.8 10.2a1.6 1.6 0 0 1-2.3-2.3l5.2-5.2a2.7 2.7 0 0 1 3.8 3.8l-5.3 5.3a3.8 3.8 0 0 1-5.4-5.4L7.5 2" />
            </svg>
            <span>{isReadingFile ? t('input.reading', locale) : t('input.insertFile', locale)}</span>
          </button>
          {isProcessing ? (
            <button
              type="button"
              className="inline-flex h-8 items-center rounded-lg border border-red-500/40 bg-red-950/40 px-3 text-xs font-medium text-red-200 transition-colors hover:bg-red-900/50"
              onClick={onCancel}
            >
              {t('input.stop', locale)}
            </button>
          ) : null}
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-lg bg-[var(--app-accent)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[var(--app-soft)] disabled:text-[var(--app-muted)] disabled:opacity-60"
            onClick={() => void submit()}
            disabled={sendDisabled}
          >
            {isSubmitting ? t('input.preparing', locale) : t('input.send', locale)}
          </button>
        </div>
      </div>
      {attachmentChips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 px-1.5 pb-1">
          {attachmentChips.map((chip) => (
            <div
              key={chip.id}
              className={`flex max-w-full items-center gap-2 rounded-md border px-2 py-1 text-xs ${
                chip.phase === 'error'
                  ? 'border-red-500/40 bg-red-950/35 text-red-200'
                  : 'border-[var(--app-line)] bg-[var(--app-soft)] text-[var(--app-ink)]'
              }`}
            >
              <span className="max-w-48 truncate" title={attachmentChipName(chip)}>
                {attachmentChipName(chip)}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-[var(--app-muted)]">
                {formatAttachmentSize(attachmentChipSize(chip), locale)}
              </span>
              {chip.phase === 'reading' ? <span className="shrink-0 text-[var(--app-muted)]">{t('input.reading', locale)}</span> : null}
              {chip.phase === 'error' ? (
                <span className="max-w-64 truncate text-red-300" title={chip.message}>
                  {chip.message}
                </span>
              ) : null}
              <button
                type="button"
                className="shrink-0 text-sm leading-none text-[var(--app-muted)] hover:text-[var(--app-ink)] disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => removeAttachmentChip(chip.id)}
                disabled={isProcessing}
                aria-label={`${t('input.removeFile', locale)} ${attachmentChipName(chip)}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {attachmentError ? (
        <div className="rounded-md border border-red-500/40 bg-red-950/35 px-3 py-1.5 text-xs text-red-200" role="alert">
          {attachmentError}
        </div>
      ) : null}
    </div>
  );
}

function dragLeaveStayedInside(currentTarget: HTMLDivElement, relatedTarget: EventTarget | null): boolean {
  if (!relatedTarget || typeof Node === 'undefined' || !(relatedTarget instanceof Node)) return false;
  return currentTarget.contains(relatedTarget);
}

function formatAttachmentSize(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${bytes} B`;
  const value = bytes / 1024;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)} KB`;
}
