import type {
  ItemAnalytics,
  PeriodBucket,
  PeriodType,
  PeriodWindow,
  QuotaItem,
  QuotaLog,
  QuotaStatus,
} from '../types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function startOfLocalDay(dateOrMs: Date | number): Date {
  const d = new Date(dateOrMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function addLocalDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 0, 0, 0, 0);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatMonthDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getPeriodTypeLabel(item: Pick<QuotaItem, 'periodType' | 'customDays'>): string {
  switch (item.periodType) {
    case 'daily':
      return '每日';
    case 'weekly':
      return '每周';
    case 'monthly':
      return '每月';
    case 'custom':
      return `每 ${Math.max(1, item.customDays ?? 3)} 天`;
  }
}

export function getPeriodDetailLabel(
  item: Pick<QuotaItem, 'periodType' | 'customDays' | 'weekStartsOn'>
): string {
  switch (item.periodType) {
    case 'daily':
      return '每日 00:00 重置';
    case 'weekly':
      return item.weekStartsOn === 1 ? '每周一重置' : '每周日重置';
    case 'monthly':
      return '每月 1 日重置';
    case 'custom':
      return `每 ${Math.max(1, item.customDays ?? 3)} 天自动重置`;
  }
}

function getWeekStart(date: Date, weekStartsOn: 1 | 0): Date {
  const dayStart = startOfLocalDay(date);
  const dow = dayStart.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = (dow - weekStartsOn + 7) % 7;
  return addLocalDays(dayStart, -diff);
}

function wholeDaysBetween(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.floor((utcB - utcA) / MS_PER_DAY);
}

export function getPeriodWindow(
  item: Pick<QuotaItem, 'periodType' | 'customDays' | 'weekStartsOn' | 'anchorDate' | 'createdAt'>,
  referenceMs: number = Date.now(),
  offsetPeriods: number = 0
): PeriodWindow {
  const ref = startOfLocalDay(referenceMs);

  if (item.periodType === 'daily') {
    const start = addLocalDays(ref, offsetPeriods);
    const end = addLocalDays(start, 1);
    const md = `${start.getMonth() + 1}/${start.getDate()}`;
    return {
      key: `D:${formatDateKey(start)}`,
      start: start.getTime(),
      end: end.getTime(),
      label: offsetPeriods === 0 ? '今日' : offsetPeriods === -1 ? '昨日' : `${start.getMonth() + 1}月${start.getDate()}日`,
      shortLabel: md,
      rangeText: `${start.getFullYear()}/${md}`,
    };
  }

  if (item.periodType === 'weekly') {
    const currentWeekStart = getWeekStart(ref, item.weekStartsOn);
    const start = addLocalDays(currentWeekStart, offsetPeriods * 7);
    const end = addLocalDays(start, 7);
    const endInclusive = addLocalDays(end, -1);
    const startText = `${start.getMonth() + 1}/${start.getDate()}`;
    const endText = `${endInclusive.getMonth() + 1}/${endInclusive.getDate()}`;
    return {
      key: `W:${formatDateKey(start)}`,
      start: start.getTime(),
      end: end.getTime(),
      label: offsetPeriods === 0 ? '本周' : offsetPeriods === -1 ? '上周' : `${startText}-${endText}`,
      shortLabel: startText,
      rangeText: `${startText} ~ ${endText}`,
    };
  }

  if (item.periodType === 'monthly') {
    const start = new Date(ref.getFullYear(), ref.getMonth() + offsetPeriods, 1, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1, 0, 0, 0, 0);
    const endInclusive = addLocalDays(end, -1);
    return {
      key: `M:${start.getFullYear()}-${pad2(start.getMonth() + 1)}`,
      start: start.getTime(),
      end: end.getTime(),
      label: offsetPeriods === 0 ? '本月' : offsetPeriods === -1 ? '上月' : `${start.getFullYear()}年${start.getMonth() + 1}月`,
      shortLabel: `${start.getMonth() + 1}月`,
      rangeText: `${start.getMonth() + 1}/1 ~ ${endInclusive.getMonth() + 1}/${endInclusive.getDate()}`,
    };
  }

  // custom N-day period
  const span = Math.max(1, Math.floor(item.customDays ?? 3));
  const anchor = startOfLocalDay(item.anchorDate || item.createdAt);
  const diffDays = wholeDaysBetween(anchor, ref);
  const currentIndex = Math.floor(diffDays / span);
  const targetIndex = currentIndex + offsetPeriods;
  const start = addLocalDays(anchor, targetIndex * span);
  const end = addLocalDays(start, span);
  const endInclusive = addLocalDays(end, -1);
  const startText = `${start.getMonth() + 1}/${start.getDate()}`;
  const endText = `${endInclusive.getMonth() + 1}/${endInclusive.getDate()}`;

  return {
    key: `C${span}:${formatDateKey(start)}`,
    start: start.getTime(),
    end: end.getTime(),
    label: offsetPeriods === 0 ? '本周期' : `${startText}-${endText}`,
    shortLabel: startText,
    rangeText: span === 1 ? startText : `${startText} ~ ${endText}`,
  };
}

export function getRecentPeriodWindows(
  item: Pick<QuotaItem, 'periodType' | 'customDays' | 'weekStartsOn' | 'anchorDate' | 'createdAt'>,
  count: number,
  referenceMs: number = Date.now()
): PeriodWindow[] {
  const safeCount = Math.max(1, count);
  const windows: PeriodWindow[] = [];
  for (let i = -(safeCount - 1); i <= 0; i++) {
    windows.push(getPeriodWindow(item, referenceMs, i));
  }
  return windows;
}

export function computeQuotaStatus(count: number, limit: number): QuotaStatus {
  if (count > limit) return 'exceeded';
  if (count === limit) return 'at_limit';
  if (limit > 1 && (count === limit - 1 || count / limit >= 0.75)) return 'warning';
  return 'safe';
}

export function buildPeriodBucket(
  window: PeriodWindow,
  limit: number,
  itemLogs: QuotaLog[]
): PeriodBucket {
  const bucketLogs = itemLogs
    .filter((l) => l.timestamp >= window.start && l.timestamp < window.end)
    .sort((a, b) => b.timestamp - a.timestamp);
  const count = bucketLogs.length;
  const overCount = Math.max(0, count - limit);

  return {
    window,
    count,
    limit,
    overCount,
    status: computeQuotaStatus(count, limit),
    logs: bucketLogs,
  };
}

export function getDefaultHistoryCount(periodType: PeriodType): number {
  switch (periodType) {
    case 'daily':
      return 10;
    case 'weekly':
      return 8;
    case 'monthly':
      return 6;
    case 'custom':
      return 8;
  }
}

export function computeItemAnalytics(
  item: QuotaItem,
  allLogs: QuotaLog[],
  referenceMs: number = Date.now(),
  numPeriods?: number
): ItemAnalytics {
  const itemLogs = allLogs.filter((l) => l.itemId === item.id);
  const count = numPeriods ?? getDefaultHistoryCount(item.periodType);
  const windows = getRecentPeriodWindows(item, count, referenceMs);
  const history = windows.map((w) => buildPeriodBucket(w, item.limit, itemLogs));
  const current = history[history.length - 1];

  // For compliance rate, evaluate from the earliest period that either has logs or contains createdAt
  const earliestLogTs = itemLogs.reduce((min, l) => Math.min(min, l.timestamp), item.createdAt);
  const activeStart = Math.min(earliestLogTs, item.createdAt);
  const evaluated = history.filter((b) => b.window.end > activeStart);
  const basis = evaluated.length > 0 ? evaluated : [current];

  const compliantPeriods = basis.filter((b) => b.count <= b.limit).length;
  const exceededPeriods = basis.filter((b) => b.count > b.limit).length;
  const complianceRate = Math.round((compliantPeriods / basis.length) * 100);

  let streak = 0;
  for (let i = basis.length - 1; i >= 0; i--) {
    if (basis[i].count <= basis[i].limit) {
      streak++;
    } else {
      break;
    }
  }

  const totalCount = itemLogs.length;
  const sumInBasis = basis.reduce((sum, b) => sum + b.count, 0);
  const averagePerPeriod = Number((sumInBasis / basis.length).toFixed(1));

  return {
    current,
    history,
    complianceRate,
    compliantPeriods,
    exceededPeriods,
    totalCount,
    averagePerPeriod,
    streak,
  };
}

export function formatCountdown(endMs: number, nowMs: number = Date.now()): string {
  const diff = Math.max(0, endMs - nowMs);
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days} 天 ${hours} 小时后重置`;
  }
  if (hours > 0) {
    return `${hours} 小时 ${minutes} 分钟后重置`;
  }
  if (minutes > 0) {
    return `${minutes} 分钟后重置`;
  }
  return '即将重置';
}
