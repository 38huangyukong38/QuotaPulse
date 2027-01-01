import { useState } from 'react';
import {
  Check,
  Clock,
  Pencil,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import type { PeriodBucket, QuotaItem, QuotaLog } from '../types';
import {
  formatCountdown,
  formatDateTime,
  getPeriodDetailLabel,
  getPeriodTypeLabel,
} from '../lib/period';
import { IconBadge } from './IconBadge';
import { PhotoThumb } from './PhotoLightbox';

interface ItemDetailSheetProps {
  item: QuotaItem;
  bucket: PeriodBucket;
  nowMs: number;
  onClose: () => void;
  onEditItem: (item: QuotaItem) => void;
  onDeleteLog: (logId: string) => void;
  onUpdateLogNote: (logId: string, note: string) => void;
  onPreviewPhoto: (src: string, caption?: string) => void;
}

export function ItemDetailSheet({
  item,
  bucket,
  nowMs,
  onClose,
  onEditItem,
  onDeleteLog,
  onUpdateLogNote,
  onPreviewPhoto,
}: ItemDetailSheetProps) {
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const startEditNote = (log: QuotaLog) => {
    setEditingLogId(log.id);
    setDraftNote(log.note ?? '');
  };

  const commitNote = (logId: string) => {
    onUpdateLogNote(logId, draftNote.trim());
    setEditingLogId(null);
    setDraftNote('');
  };

  const latestLog = bucket.logs[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up pb-safe flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <IconBadge icon={item.icon} color={item.color} size="sm" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{item.name}</h2>
              <p className="text-xs text-slate-500">
                {getPeriodTypeLabel(item)}上限 {item.limit} 次 ·{' '}
                {getPeriodDetailLabel(item)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary strip */}
        <div className="px-5 pt-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <div>
              <div className="text-xs text-slate-500">
                {bucket.window.label}（{bucket.window.rangeText}）
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span
                  className={`text-2xl font-bold ${
                    bucket.overCount > 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {bucket.count}
                </span>
                <span className="text-sm text-slate-400">/ {bucket.limit} 次</span>
                {bucket.overCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    超标 +{bucket.overCount}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" />
                {formatCountdown(bucket.window.end, nowMs)}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onEditItem(item)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50"
              >
                <Settings2 className="h-3.5 w-3.5" />
                编辑规则
              </button>
              {latestLog && (
                <button
                  type="button"
                  onClick={() => onDeleteLog(latestLog.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  撤销 -1
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Current period log list */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {bucket.window.label}记录明细（{bucket.logs.length}）
            </span>
          </div>

          {bucket.logs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
              本周期还没有记录，继续保持！
            </div>
          ) : (
            <div className="space-y-2">
              {bucket.logs.map((log, idx) => {
                const seq = bucket.logs.length - idx;
                const isEditing = editingLogId === log.id;
                return (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white text-[11px] font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                          {seq}
                        </span>
                        <span className="font-medium text-slate-700">
                          {formatDateTime(log.timestamp)}
                        </span>
                        {log.amount !== undefined && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200">
                            ¥{log.amount}
                          </span>
                        )}
                        {log.isOverLimit && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                            超标
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditNote(log)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                          aria-label="编辑备注"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="删除记录"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="mt-2 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          maxLength={60}
                          autoFocus
                          placeholder="输入简短备注..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitNote(log.id);
                            if (e.key === 'Escape') setEditingLogId(null);
                          }}
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitNote(log.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white"
                          aria-label="保存备注"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      (log.note || log.photoId) && (
                        <div className="mt-2 flex items-center gap-2.5 pl-7">
                          {log.photoId && (
                            <PhotoThumb
                              photoId={log.photoId}
                              onPreview={(src) =>
                                onPreviewPhoto(
                                  src,
                                  `${item.name} · ${formatDateTime(log.timestamp)}${
                                    log.note ? ` · ${log.note}` : ''
                                  }`
                                )
                              }
                            />
                          )}
                          {log.note && (
                            <p className="text-xs leading-relaxed text-slate-500">
                              {log.note}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
