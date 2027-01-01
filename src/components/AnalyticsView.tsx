import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Flame,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { ItemAnalytics, PeriodBucket, QuotaItem, QuotaLog } from '../types';
import {
  computeItemAnalytics,
  formatDateTime,
  getPeriodTypeLabel,
} from '../lib/period';
import { IconBadge } from './IconBadge';
import { PhotoThumb } from './PhotoLightbox';

interface AnalyticsViewProps {
  items: QuotaItem[];
  logs: QuotaLog[];
  nowMs: number;
  onDeleteLog: (logId: string) => void;
  onPreviewPhoto: (src: string, caption?: string) => void;
}

interface PeriodChartProps {
  analytics: ItemAnalytics;
  selectedIndex: number;
  onSelect: (index: number) => void;
}

function PeriodChart({ analytics, selectedIndex, onSelect }: PeriodChartProps) {
  const { history } = analytics;
  const limit = analytics.current.limit;
  const maxCount = Math.max(limit + 1, ...history.map((b) => b.count), 2);

  const chartHeight = 148;
  const topPad = 20;
  const bottomPad = 28;
  const plotHeight = chartHeight - topPad - bottomPad;
  const barSlot = 42;
  const rightGutter = 54;
  const svgWidth = Math.max(320, history.length * barSlot + 16 + rightGutter);
  const plotRight = svgWidth - rightGutter;
  const limitY = topPad + plotHeight - (limit / maxCount) * plotHeight;

  return (
    <div className="overflow-x-auto pb-1">
      <svg
        viewBox={`0 0 ${svgWidth} ${chartHeight}`}
        className="h-[168px] w-full min-w-[300px] select-none"
        role="img"
        aria-label="历史周期记录柱状图"
      >
        {/* Subtle horizontal baseline */}
        <line
          x1={8}
          y1={topPad + plotHeight}
          x2={plotRight}
          y2={topPad + plotHeight}
          stroke="#E2E8F0"
          strokeWidth={1}
        />

        {/* Period bars */}
        {history.map((bucket, idx) => {
          const centerX = 12 + idx * barSlot + barSlot / 2;
          const barWidth = 22;
          const rawH = (bucket.count / maxCount) * plotHeight;
          const barH = bucket.count === 0 ? 4 : Math.max(8, rawH);
          const barY = topPad + plotHeight - barH;
          const isSelected = idx === selectedIndex;

          const fill =
            bucket.count === 0
              ? '#E2E8F0'
              : bucket.status === 'exceeded'
                ? '#F43F5E'
                : bucket.status === 'at_limit'
                  ? '#334155'
                  : bucket.status === 'warning'
                    ? '#F59E0B'
                    : '#10B981';

          return (
            <g
              key={bucket.window.key}
              onClick={() => onSelect(idx)}
              className="cursor-pointer"
            >
              {/* Selection highlight backdrop */}
              {isSelected && (
                <rect
                  x={centerX - barSlot / 2 + 3}
                  y={4}
                  width={barSlot - 6}
                  height={chartHeight - 6}
                  rx={10}
                  fill="#F1F5F9"
                />
              )}

              {/* Value label above bar */}
              <text
                x={centerX}
                y={barY - 5}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={isSelected ? 700 : 600}
                fill={bucket.status === 'exceeded' ? '#E11D48' : '#475569'}
              >
                {bucket.count}
              </text>

              {/* Rounded bar */}
              <rect
                x={centerX - barWidth / 2}
                y={barY}
                width={barWidth}
                height={barH}
                rx={6}
                fill={fill}
                opacity={isSelected ? 1 : 0.85}
              />

              {/* X-axis label */}
              <text
                x={centerX}
                y={chartHeight - 8}
                textAnchor="middle"
                fontSize={10}
                fontWeight={isSelected ? 700 : 500}
                fill={isSelected ? '#0F172A' : '#64748B'}
              >
                {idx === history.length - 1 ? '当前' : bucket.window.shortLabel}
              </text>
            </g>
          );
        })}

        {/* Limit threshold dashed line + dedicated right-gutter pill (never overlaps bars) */}
        <line
          x1={8}
          y1={limitY}
          x2={plotRight}
          y2={limitY}
          stroke="#F43F5E"
          strokeWidth={1.25}
          strokeDasharray="4 4"
          opacity={0.75}
        />
        <rect
          x={plotRight + 4}
          y={Math.max(4, limitY - 8.5)}
          width={46}
          height={17}
          rx={5}
          fill="#FFF1F2"
          stroke="#FECDD3"
          strokeWidth={0.75}
        />
        <text
          x={plotRight + 27}
          y={Math.max(15.5, limitY + 3)}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={600}
          fill="#E11D48"
        >
          上限 {limit}
        </text>
      </svg>
    </div>
  );
}

export function AnalyticsView({
  items,
  logs,
  nowMs,
  onDeleteLog,
  onPreviewPhoto,
}: AnalyticsViewProps) {
  const [selectedItemId, setSelectedItemId] = useState<string>(() => items[0]?.id ?? '');

  useEffect(() => {
    if (items.length > 0 && !items.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(items[0].id);
    }
  }, [items, selectedItemId]);

  const analyticsMap = useMemo(() => {
    const map = new Map<string, ItemAnalytics>();
    for (const item of items) {
      map.set(item.id, computeItemAnalytics(item, logs, nowMs));
    }
    return map;
  }, [items, logs, nowMs]);

  const selectedItem = items.find((i) => i.id === selectedItemId) ?? items[0];
  const selectedAnalytics = selectedItem ? analyticsMap.get(selectedItem.id) : undefined;

  const [selectedBarIdx, setSelectedBarIdx] = useState<number>(0);

  useEffect(() => {
    if (selectedAnalytics) {
      setSelectedBarIdx(selectedAnalytics.history.length - 1);
    }
  }, [selectedItem?.id, selectedAnalytics?.history.length]);

  // Overall compliance summary across all items
  const overallStats = useMemo(() => {
    let compliant = 0;
    let exceeded = 0;
    let maxStreak = 0;
    for (const a of analyticsMap.values()) {
      compliant += a.compliantPeriods;
      exceeded += a.exceededPeriods;
      maxStreak = Math.max(maxStreak, a.streak);
    }
    const total = compliant + exceeded;
    return {
      rate: total > 0 ? Math.round((compliant / total) * 100) : 100,
      exceeded,
      maxStreak,
      totalLogs: logs.length,
    };
  }, [analyticsMap, logs.length]);

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
        <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 text-sm font-semibold text-slate-700">暂无统计数据</p>
        <p className="mt-1 text-xs text-slate-400">
          先在「记录」页面创建一个限额项目吧
        </p>
      </div>
    );
  }

  const activeBucket: PeriodBucket | undefined =
    selectedAnalytics?.history[
      Math.min(selectedBarIdx, (selectedAnalytics?.history.length ?? 1) - 1)
    ];

  return (
    <div className="space-y-4">
      {/* Global KPI grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            总周期达标率
          </div>
          <div className="mt-1.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              {overallStats.rate}%
            </span>
            <span className="text-xs text-slate-400">未超标</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            最长连续达标
          </div>
          <div className="mt-1.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              {overallStats.maxStreak}
            </span>
            <span className="text-xs text-slate-400">个周期</span>
          </div>
        </div>
      </div>

      {/* Item selector pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => {
          const active = item.id === selectedItem?.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedItemId(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{item.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {getPeriodTypeLabel(item)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected item chart card */}
      {selectedItem && selectedAnalytics && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <IconBadge icon={selectedItem.icon} color={selectedItem.color} size="sm" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedItem.name} · 历史周期趋势
                </h3>
                <p className="text-[11px] text-slate-500">
                  {getPeriodTypeLabel(selectedItem)}上限 {selectedItem.limit} 次 · 均值{' '}
                  {selectedAnalytics.averagePerPeriod} 次/周期
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold tabular-nums text-emerald-600">
                达标 {selectedAnalytics.complianceRate}%
              </div>
              <div className="text-[11px] text-slate-400">
                超标 {selectedAnalytics.exceededPeriods} 次
              </div>
            </div>
          </div>

          <div className="mt-3">
            <PeriodChart
              analytics={selectedAnalytics}
              selectedIndex={selectedBarIdx}
              onSelect={setSelectedBarIdx}
            />
          </div>

          {/* Selected period detail strip */}
          {activeBucket && (
            <div className="mt-2 rounded-2xl bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800">
                    {activeBucket.window.label}
                  </span>
                  <span className="ml-2 text-[11px] text-slate-500">
                    {activeBucket.window.rangeText}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold tabular-nums text-slate-900">
                    {activeBucket.count} / {activeBucket.limit} 次
                  </span>
                  {activeBucket.overCount > 0 ? (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                      超标 +{activeBucket.overCount}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      达标
                    </span>
                  )}
                </div>
              </div>

              {activeBucket.logs.length > 0 ? (
                <div className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2">
                  {activeBucket.logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        {log.photoId && (
                          <PhotoThumb
                            photoId={log.photoId}
                            onPreview={(src) =>
                              onPreviewPhoto(
                                src,
                                `${selectedItem.name} · ${formatDateTime(log.timestamp)}${
                                  log.note ? ` · ${log.note}` : ''
                                }`
                              )
                            }
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="shrink-0 tabular-nums text-slate-500">
                              {formatDateTime(log.timestamp)}
                            </span>
                            {log.amount !== undefined && (
                              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200">
                                ¥{log.amount}
                              </span>
                            )}
                            {log.isOverLimit && (
                              <span className="shrink-0 rounded bg-rose-100 px-1 py-0.5 text-[10px] font-semibold text-rose-700">
                                超标
                              </span>
                            )}
                          </div>
                          {log.note && (
                            <div className="mt-0.5 truncate text-slate-600">
                              {log.note}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="删除此条记录"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  该周期无消费记录（0 次）
                </p>
              )}
            </div>
          )}

          {/* Mini item metrics */}
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                <Award className="h-3 w-3 text-emerald-500" />
                连续达标
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                {selectedAnalytics.streak} 周期
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                <TrendingUp className="h-3 w-3 text-sky-500" />
                累计次数
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                {selectedAnalytics.totalCount} 次
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">达标 / 超标</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                {selectedAnalytics.compliantPeriods} / {selectedAnalytics.exceededPeriods}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-item quick comparison */}
      {items.length > 1 && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          <h3 className="text-sm font-bold text-slate-900">各项目达标总览</h3>
          <div className="mt-3 space-y-3">
            {items.map((item) => {
              const a = analyticsMap.get(item.id);
              if (!a) return null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-slate-50/80 px-3 py-2.5 text-left transition hover:bg-slate-100/80"
                >
                  <div className="flex items-center gap-2.5">
                    <IconBadge icon={item.icon} color={item.color} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        当前 {a.current.count}/{a.current.limit} · 均值 {a.averagePerPeriod} 次
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-sm font-bold tabular-nums ${
                        a.complianceRate >= 80
                          ? 'text-emerald-600'
                          : a.complianceRate >= 50
                            ? 'text-amber-600'
                            : 'text-rose-600'
                      }`}
                    >
                      {a.complianceRate}%
                    </div>
                    <div className="text-[10px] text-slate-400">周期达标率</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
