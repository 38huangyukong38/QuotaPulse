import { useState } from 'react';
import { Clock, Lock, Plus, ShieldAlert } from 'lucide-react';
import type { PeriodBucket, QuotaItem } from '../types';
import {
  formatCountdown,
  getPeriodDetailLabel,
  getPeriodTypeLabel,
} from '../lib/period';
import { COLOR_STYLES, IconBadge } from './IconBadge';

interface QuotaCardProps {
  item: QuotaItem;
  bucket: PeriodBucket;
  nowMs: number;
  onIncrement: (item: QuotaItem, bucket: PeriodBucket) => void;
  onHardBlocked: (item: QuotaItem, bucket: PeriodBucket) => void;
  onOpenDetail: (item: QuotaItem) => void;
}

export function QuotaCard({
  item,
  bucket,
  nowMs,
  onIncrement,
  onHardBlocked,
  onOpenDetail,
}: QuotaCardProps) {
  const [shaking, setShaking] = useState(false);
  const { count, limit, status, overCount, window } = bucket;
  const isAtOrOver = count >= limit;
  const isHardLocked = item.limitMode === 'hard' && isAtOrOver;
  const remaining = Math.max(0, limit - count);
  const palette = COLOR_STYLES[item.color] ?? COLOR_STYLES.emerald;

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    setTimeout(() => setShaking(false), 380);
  };

  const handleActionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isHardLocked) {
      triggerShake();
      onHardBlocked(item, bucket);
      return;
    }
    onIncrement(item, bucket);
  };

  const statusMeta = (() => {
    if (status === 'exceeded') {
      return {
        badge: `超标 +${overCount}`,
        badgeClass: 'bg-rose-100 text-rose-700',
        barColor: 'bg-rose-500',
        cardBorder: 'border-rose-200/90',
        countColor: 'text-rose-600',
      };
    }
    if (status === 'at_limit') {
      return {
        badge: item.limitMode === 'hard' ? '已达上限 · 已锁定' : '已达上限',
        badgeClass:
          item.limitMode === 'hard'
            ? 'bg-slate-200/90 text-slate-700'
            : 'bg-rose-50 text-rose-600',
        barColor: item.limitMode === 'hard' ? 'bg-slate-500' : 'bg-rose-500',
        cardBorder:
          item.limitMode === 'hard' ? 'border-slate-200' : 'border-rose-200/80',
        countColor: item.limitMode === 'hard' ? 'text-slate-700' : 'text-rose-600',
      };
    }
    if (status === 'warning') {
      return {
        badge: `仅剩 ${remaining} 次`,
        badgeClass: 'bg-amber-100 text-amber-800',
        barColor: 'bg-amber-500',
        cardBorder: 'border-amber-200/80',
        countColor: 'text-amber-600',
      };
    }
    return {
      badge: `剩余 ${remaining} 次`,
      badgeClass: 'bg-emerald-50 text-emerald-700',
      barColor: 'bg-emerald-500',
      cardBorder: 'border-slate-200/80',
      countColor: 'text-slate-900',
    };
  })();

  const showSegments = limit <= 10;
  const pct = Math.min(100, Math.round((count / Math.max(1, limit)) * 100));

  return (
    <div
      onClick={() => onOpenDetail(item)}
      className={`group relative cursor-pointer rounded-2xl border bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all active:scale-[0.995] ${statusMeta.cardBorder} ${shaking ? 'animate-shake' : ''}`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <IconBadge icon={item.icon} color={item.color} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-base font-semibold text-slate-900">
                {item.name}
              </h3>
              <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {getPeriodTypeLabel(item)}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span>{getPeriodDetailLabel(item)}</span>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-0.5">
                {item.limitMode === 'hard' ? (
                  <>
                    <Lock className="h-3 w-3 text-slate-400" />
                    硬锁定
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3 w-3 text-amber-500" />
                    软提醒
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Count readout */}
        <div className="shrink-0 text-right">
          <div className="flex items-baseline justify-end gap-0.5 tabular-nums">
            <span className={`text-2xl font-bold leading-none ${statusMeta.countColor}`}>
              {count}
            </span>
            <span className="text-sm font-medium text-slate-400">/ {limit}</span>
          </div>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
          >
            {statusMeta.badge}
          </span>
        </div>
      </div>

      {/* Progress visualization */}
      <div className="mt-3.5">
        {showSegments ? (
          <div className="flex items-center gap-1.5">
            {Array.from({ length: limit }).map((_, idx) => {
              const filled = idx < count;
              return (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition-colors duration-200 ${
                    filled ? statusMeta.barColor : 'bg-slate-100'
                  }`}
                />
              );
            })}
            {overCount > 0 && (
              <div className="flex h-2 items-center gap-1 pl-0.5">
                {Array.from({ length: Math.min(overCount, 3) }).map((_, idx) => (
                  <div
                    key={`over-${idx}`}
                    className="h-2 w-2 rounded-full bg-rose-600 ring-2 ring-rose-100"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${statusMeta.barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Footer Row: Countdown & +1 Action */}
      <div className="mt-3.5 flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>{formatCountdown(window.end, nowMs)}</span>
        </div>

        <button
          type="button"
          onClick={handleActionClick}
          className={`inline-flex h-10 min-w-[104px] items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-all active:scale-95 ${
            isHardLocked
              ? 'bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200'
              : isAtOrOver
                ? 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200 hover:bg-rose-100'
                : `${palette.solidBg} text-white shadow-sm`
          }`}
        >
          {isHardLocked ? (
            <>
              <Lock className="h-3.5 w-3.5" />
              已达上限
            </>
          ) : isAtOrOver ? (
            <>
              <Plus className="h-4 w-4 stroke-[2.5]" />
              超标 +1
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 stroke-[2.5]" />
              记一次
            </>
          )}
        </button>
      </div>
    </div>
  );
}
