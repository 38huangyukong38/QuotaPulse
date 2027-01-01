import type { AppData, QuotaItem, QuotaLog } from '../types';
import { addLocalDays, startOfLocalDay } from './period';

const STORAGE_KEY = 'quotapulse_data_v1';
const CURRENT_VERSION = 1;

export function generateId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createStarterData(now: number = Date.now()): AppData {
  const anchor = startOfLocalDay(now).getTime();
  return {
    version: CURRENT_VERSION,
    items: [
      {
        id: 'item_takeout',
        name: '外卖',
        icon: 'utensils',
        color: 'orange',
        periodType: 'weekly',
        weekStartsOn: 1,
        limit: 3,
        limitMode: 'soft',
        createdAt: now,
        anchorDate: anchor,
      },
      {
        id: 'item_coffee',
        name: '咖啡',
        icon: 'coffee',
        color: 'amber',
        periodType: 'weekly',
        weekStartsOn: 1,
        limit: 4,
        limitMode: 'hard',
        createdAt: now,
        anchorDate: anchor,
      },
    ],
    logs: [],
    settings: {
      hapticsEnabled: true,
      defaultWeekStartsOn: 1,
    },
  };
}

export function createDemoData(now: number = Date.now()): AppData {
  const today = startOfLocalDay(now);
  const fourWeeksAgo = addLocalDays(today, -28).getTime();
  const base = createStarterData(fourWeeksAgo);

  const milkTea: QuotaItem = {
    id: 'item_milktea',
    name: '奶茶甜饮',
    icon: 'cup-soda',
    color: 'rose',
    periodType: 'monthly',
    weekStartsOn: 1,
    limit: 5,
    limitMode: 'hard',
    createdAt: fourWeeksAgo,
    anchorDate: fourWeeksAgo,
  };
  base.items.push(milkTea);

  const logs: QuotaLog[] = [];
  const pushLog = (itemId: string, daysAgo: number, hour: number, isOverLimit: boolean, note?: string) => {
    const d = addLocalDays(today, -daysAgo);
    d.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
    if (d.getTime() <= now) {
      logs.push({
        id: generateId('log'),
        itemId,
        timestamp: d.getTime(),
        isOverLimit,
        note,
      });
    }
  };

  // Takeout logs across past 4 weeks (weekly limit 3, soft)
  pushLog('item_takeout', 25, 12, false, '工作日午餐');
  pushLog('item_takeout', 23, 19, false, '加班晚餐');
  pushLog('item_takeout', 19, 12, false);
  pushLog('item_takeout', 17, 18, false);
  pushLog('item_takeout', 16, 20, false);
  pushLog('item_takeout', 15, 12, true, '下雨不想做饭');
  pushLog('item_takeout', 11, 12, false);
  pushLog('item_takeout', 9, 19, false);
  pushLog('item_takeout', 8, 12, false);
  pushLog('item_takeout', 2, 12, false, '麻辣烫');
  pushLog('item_takeout', 1, 19, false, '轻食沙拉');

  // Coffee logs across past 4 weeks (weekly limit 4, hard)
  pushLog('item_coffee', 26, 9, false, '冰美式');
  pushLog('item_coffee', 24, 10, false, '拿铁');
  pushLog('item_coffee', 22, 14, false);
  pushLog('item_coffee', 18, 9, false);
  pushLog('item_coffee', 17, 9, false);
  pushLog('item_coffee', 16, 14, false);
  pushLog('item_coffee', 15, 10, false);
  pushLog('item_coffee', 11, 9, false, '生椰拿铁');
  pushLog('item_coffee', 10, 14, false);
  pushLog('item_coffee', 8, 9, false);
  pushLog('item_coffee', 2, 9, false, '澳白');
  pushLog('item_coffee', 1, 10, false, '冰美式');
  pushLog('item_coffee', 0, 9, false, '早八续命');

  // Milk tea logs (monthly limit 5)
  pushLog('item_milktea', 20, 15, false, '少糖去冰');
  pushLog('item_milktea', 12, 16, false, '水果茶');
  pushLog('item_milktea', 3, 15, false, '周末逛街');

  base.logs = logs.sort((a, b) => b.timestamp - a.timestamp);
  return base;
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = createStarterData();
      saveAppData(starter);
      return starter;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return normalizeAppData(parsed);
  } catch {
    return createStarterData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in restricted webviews
  }
}

export function normalizeAppData(parsed: Partial<AppData>): AppData {
  const fallback = createStarterData();
  const items: QuotaItem[] = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it): it is QuotaItem => Boolean(it && typeof it.id === 'string' && typeof it.name === 'string'))
        .map((it) => ({
          id: it.id,
          name: it.name.trim().slice(0, 24) || '未命名项目',
          icon: it.icon || 'sparkles',
          color: it.color || 'emerald',
          periodType:
            it.periodType === 'daily' ||
            it.periodType === 'weekly' ||
            it.periodType === 'monthly' ||
            it.periodType === 'custom'
              ? it.periodType
              : 'weekly',
          customDays: it.periodType === 'custom' ? Math.max(1, Math.min(365, Math.floor(Number(it.customDays) || 3))) : undefined,
          weekStartsOn: it.weekStartsOn === 0 ? 0 : 1,
          limit: Math.max(1, Math.min(999, Math.floor(Number(it.limit) || 1))),
          limitMode: it.limitMode === 'hard' ? 'hard' : 'soft',
          createdAt: typeof it.createdAt === 'number' ? it.createdAt : Date.now(),
          anchorDate: typeof it.anchorDate === 'number' ? it.anchorDate : startOfLocalDay(Date.now()).getTime(),
        }))
    : fallback.items;

  const validItemIds = new Set(items.map((i) => i.id));
  const logs: QuotaLog[] = Array.isArray(parsed.logs)
    ? parsed.logs
        .filter(
          (l): l is QuotaLog =>
            Boolean(l && typeof l.id === 'string' && typeof l.itemId === 'string' && typeof l.timestamp === 'number' && validItemIds.has(l.itemId))
        )
        .map((l) => ({
          id: l.id,
          itemId: l.itemId,
          timestamp: l.timestamp,
          note: typeof l.note === 'string' ? l.note.slice(0, 80) : undefined,
          amount:
            typeof l.amount === 'number' && Number.isFinite(l.amount) && l.amount >= 0
              ? Number(l.amount.toFixed(2))
              : undefined,
          photoId: typeof l.photoId === 'string' && l.photoId ? l.photoId : undefined,
          isOverLimit: Boolean(l.isOverLimit),
        }))
        .sort((a, b) => b.timestamp - a.timestamp)
    : [];

  return {
    version: CURRENT_VERSION,
    items,
    logs,
    settings: {
      hapticsEnabled: parsed.settings?.hapticsEnabled ?? true,
      defaultWeekStartsOn: parsed.settings?.defaultWeekStartsOn === 0 ? 0 : 1,
    },
  };
}

export function exportAppDataJson(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedJson(jsonText: string): AppData {
  const parsed = JSON.parse(jsonText) as Partial<AppData>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
    throw new Error('备份文件格式不正确，缺少 items 列表');
  }
  return normalizeAppData(parsed);
}
