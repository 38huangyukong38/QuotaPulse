export type PeriodType = 'daily' | 'weekly' | 'monthly' | 'custom';

export type LimitMode = 'hard' | 'soft';

export type QuotaIconKey =
  | 'utensils'
  | 'coffee'
  | 'cup-soda'
  | 'cake'
  | 'shopping-bag'
  | 'gamepad'
  | 'wine'
  | 'tv'
  | 'flame'
  | 'sparkles';

export type QuotaColorKey =
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'rose'
  | 'orange';

export interface QuotaItem {
  id: string;
  name: string;
  icon: QuotaIconKey;
  color: QuotaColorKey;
  periodType: PeriodType;
  customDays?: number;
  weekStartsOn: 1 | 0; // 1 = Monday, 0 = Sunday
  limit: number;
  limitMode: LimitMode;
  createdAt: number;
  anchorDate: number; // local start-of-day timestamp for custom cycles
}

export interface QuotaLog {
  id: string;
  itemId: string;
  timestamp: number;
  note?: string;
  amount?: number;
  photoId?: string;
  isOverLimit: boolean;
}

export interface AppSettings {
  hapticsEnabled: boolean;
  defaultWeekStartsOn: 1 | 0;
}

export interface AppData {
  version: number;
  items: QuotaItem[];
  logs: QuotaLog[];
  settings: AppSettings;
}

export interface PeriodWindow {
  key: string;
  start: number;
  end: number; // exclusive
  label: string;
  shortLabel: string;
  rangeText: string;
}

export type QuotaStatus = 'safe' | 'warning' | 'at_limit' | 'exceeded';

export interface PeriodBucket {
  window: PeriodWindow;
  count: number;
  limit: number;
  overCount: number;
  status: QuotaStatus;
  logs: QuotaLog[];
}

export interface ItemAnalytics {
  current: PeriodBucket;
  history: PeriodBucket[];
  complianceRate: number; // 0-100
  compliantPeriods: number;
  exceededPeriods: number;
  totalCount: number;
  averagePerPeriod: number;
  streak: number;
}
