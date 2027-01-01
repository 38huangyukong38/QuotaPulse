import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Clock,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { PeriodBucket, QuotaItem } from '../types';
import { getPeriodTypeLabel } from '../lib/period';
import {
  captureNativePhoto,
  compressImageToDataUrl,
  isNativeCameraAvailable,
} from '../lib/photoStore';
import { IconBadge } from './IconBadge';

export interface RecordSubmitPayload {
  timestamp: number;
  note?: string;
  amount?: number;
  photoDataUrl?: string;
}

interface RecordLogSheetProps {
  item: QuotaItem;
  bucket: PeriodBucket;
  onCancel: () => void;
  onConfirm: (payload: RecordSubmitPayload) => void;
}

function toLocalDateTimeInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function RecordLogSheet({
  item,
  bucket,
  onCancel,
  onConfirm,
}: RecordLogSheetProps) {
  const [initialNow] = useState(() => Date.now());
  const [dateTimeStr, setDateTimeStr] = useState(() =>
    toLocalDateTimeInputValue(initialNow)
  );
  const [note, setNote] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const isOverLimit = bucket.count >= bucket.limit;
  const nextCount = bucket.count + 1;
  const nextOver = Math.max(0, nextCount - bucket.limit);
  const isNearLimit = !isOverLimit && nextCount === bucket.limit;

  const parsedTimestamp = (() => {
    const t = new Date(dateTimeStr).getTime();
    return Number.isNaN(t) ? Date.now() : t;
  })();

  const isTimeModified = Math.abs(parsedTimestamp - initialNow) > 60_000;

  const handleCaptureClick = async (mode: 'camera' | 'gallery') => {
    setPhotoError(null);
    if (isNativeCameraAvailable()) {
      setPhotoBusy(true);
      try {
        const result = await captureNativePhoto(mode);
        if (result) setPhotoDataUrl(result);
      } catch {
        setPhotoError(
          mode === 'camera'
            ? '未能打开相机，请检查系统相机权限'
            : '未能打开相册，请检查存储权限'
        );
      } finally {
        setPhotoBusy(false);
      }
      return;
    }

    if (mode === 'camera') {
      cameraInputRef.current?.click();
    } else {
      galleryInputRef.current?.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const compressed = await compressImageToDataUrl(file, 960, 0.72);
      setPhotoDataUrl(compressed);
    } catch {
      setPhotoError('图片处理失败，请重试');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = amountStr.trim() ? Number(amountStr) : undefined;
    const validAmount =
      parsedAmount !== undefined &&
      Number.isFinite(parsedAmount) &&
      parsedAmount >= 0
        ? Number(parsedAmount.toFixed(2))
        : undefined;

    onConfirm({
      timestamp: parsedTimestamp,
      note: note.trim() || undefined,
      amount: validAmount,
      photoDataUrl: photoDataUrl ?? undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onCancel}
    >
      <div
        className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <IconBadge icon={item.icon} color={item.color} size="sm" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                确认记录 · {item.name}
              </h2>
              <p className="text-xs text-slate-500">
                {bucket.window.label}（{bucket.window.rangeText}）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Status preview banner */}
          {isOverLimit ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="text-xs leading-relaxed text-rose-800">
                <div className="font-bold text-rose-700">
                  已触碰{getPeriodTypeLabel(item)}上限（{bucket.count} / {bucket.limit}）
                </div>
                <div className="mt-0.5">
                  确认后将记为{' '}
                  <span className="font-bold tabular-nums">
                    {nextCount} / {bucket.limit}（超标 +{nextOver}）
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`flex items-center justify-between rounded-2xl px-4 py-3 ${
                isNearLimit
                  ? 'border border-amber-200/80 bg-amber-50/80'
                  : 'bg-slate-50'
              }`}
            >
              <div>
                <div className="text-xs text-slate-500">本次保存后计数</div>
                <div className="mt-0.5 text-xs font-medium text-slate-600">
                  {isNearLimit
                    ? '本次为本周期最后 1 次额度'
                    : `本周期还将剩余 ${Math.max(0, bucket.limit - nextCount)} 次额度`}
                </div>
              </div>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span
                  className={`text-2xl font-bold ${
                    isNearLimit ? 'text-amber-600' : 'text-slate-900'
                  }`}
                >
                  {nextCount}
                </span>
                <span className="text-sm font-medium text-slate-400">
                  / {bucket.limit}
                </span>
              </div>
            </div>
          )}

          {/* Timestamp field */}
          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                记录时间
              </label>
              {isTimeModified && (
                <button
                  type="button"
                  onClick={() => setDateTimeStr(toLocalDateTimeInputValue(Date.now()))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  恢复此刻
                </button>
              )}
            </div>
            <input
              type="datetime-local"
              value={dateTimeStr}
              onChange={(e) => setDateTimeStr(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium tabular-nums text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Photo capture / gallery attachment */}
          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Camera className="h-3.5 w-3.5 text-slate-400" />
                拍照留存凭证（选填）
              </label>
              {photoDataUrl && (
                <span className="text-[11px] font-medium text-emerald-600">
                  已压缩保存
                </span>
              )}
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {photoBusy ? (
              <div className="mt-2 flex h-28 items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                正在处理照片...
              </div>
            ) : photoDataUrl ? (
              <div className="relative mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src={photoDataUrl}
                  alt="本次记录照片预览"
                  className="h-40 w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-gradient-to-t from-slate-900/70 via-slate-900/30 to-transparent px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCaptureClick('camera')}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 backdrop-blur-xs"
                  >
                    <Camera className="h-3 w-3" />
                    重拍
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600/90 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    移除
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCaptureClick('camera')}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 active:scale-[0.98]"
                >
                  <Camera className="h-4 w-4 text-slate-600" />
                  现场拍照
                </button>
                <button
                  type="button"
                  onClick={() => void handleCaptureClick('gallery')}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 active:scale-[0.98]"
                >
                  <ImageIcon className="h-4 w-4 text-slate-600" />
                  相册选图
                </button>
              </div>
            )}

            {photoError && (
              <p className="mt-1.5 text-xs text-rose-600">{photoError}</p>
            )}
          </div>

          {/* Note + Optional amount */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-600">
                备注（选填）
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={60}
                placeholder={
                  isOverLimit ? '记下超标原因...' : '例如：生椰拿铁 / 轻食'
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                花销 ¥
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="99999"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="选填"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className={`h-12 rounded-2xl text-sm font-semibold transition active:scale-[0.98] ${
                isOverLimit
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              {isOverLimit ? '克制住，取消' : '取消'}
            </button>
            <button
              type="submit"
              disabled={photoBusy}
              className={`h-12 rounded-2xl text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 ${
                isOverLimit
                  ? 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200 hover:bg-rose-100'
                  : 'bg-slate-900 text-white shadow-sm hover:bg-slate-800'
              }`}
            >
              {isOverLimit ? '确认超标 +1' : '确认记录 +1'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
