import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeItemAnalytics,
  computeQuotaStatus,
  formatCountdown,
  getPeriodWindow,
} from './period.ts';
import type { QuotaItem, QuotaLog } from '../types.ts';

function makeItem(overrides: Partial<QuotaItem> = {}): QuotaItem {
  const created = new Date(2027, 0, 1, 8, 0, 0).getTime();
  return {
    id: 'item_1',
    name: '外卖',
    icon: 'utensils',
    color: 'orange',
    periodType: 'weekly',
    weekStartsOn: 1,
    limit: 3,
    limitMode: 'soft',
    createdAt: created,
    anchorDate: new Date(2027, 0, 1, 0, 0, 0).getTime(),
    ...overrides,
  };
}

describe('period calculations', () => {
  it('computes daily period window boundaries accurately', () => {
    const item = makeItem({ periodType: 'daily' });
    const ref = new Date(2027, 0, 15, 14, 30, 0).getTime();
    const w = getPeriodWindow(item, ref, 0);
    assert.equal(w.start, new Date(2027, 0, 15, 0, 0, 0).getTime());
    assert.equal(w.end, new Date(2027, 0, 16, 0, 0, 0).getTime());
    assert.equal(w.label, '今日');
  });

  it('computes weekly period with Monday vs Sunday start', () => {
    // 2027-01-01 is Friday
    const ref = new Date(2027, 0, 1, 10, 0, 0).getTime();

    const monItem = makeItem({ periodType: 'weekly', weekStartsOn: 1 });
    const monWin = getPeriodWindow(monItem, ref, 0);
    assert.equal(monWin.start, new Date(2026, 11, 28, 0, 0, 0).getTime());
    assert.equal(monWin.end, new Date(2027, 0, 4, 0, 0, 0).getTime());

    const sunItem = makeItem({ periodType: 'weekly', weekStartsOn: 0 });
    const sunWin = getPeriodWindow(sunItem, ref, 0);
    assert.equal(sunWin.start, new Date(2026, 11, 27, 0, 0, 0).getTime());
    assert.equal(sunWin.end, new Date(2027, 0, 3, 0, 0, 0).getTime());
  });

  it('computes monthly period boundaries including year rollover', () => {
    const item = makeItem({ periodType: 'monthly' });
    const decRef = new Date(2026, 11, 20, 12, 0, 0).getTime();
    const w = getPeriodWindow(item, decRef, 0);
    assert.equal(w.start, new Date(2026, 11, 1, 0, 0, 0).getTime());
    assert.equal(w.end, new Date(2027, 0, 1, 0, 0, 0).getTime());
  });

  it('computes custom N-day period anchored to anchorDate', () => {
    const anchor = new Date(2027, 0, 1, 0, 0, 0).getTime();
    const item = makeItem({ periodType: 'custom', customDays: 3, anchorDate: anchor });
    const ref = new Date(2027, 0, 5, 16, 0, 0).getTime();
    const w = getPeriodWindow(item, ref, 0);
    assert.equal(w.start, new Date(2027, 0, 4, 0, 0, 0).getTime());
    assert.equal(w.end, new Date(2027, 0, 7, 0, 0, 0).getTime());
  });

  it('evaluates status transitions and analytics compliance rate', () => {
    assert.equal(computeQuotaStatus(0, 3), 'safe');
    assert.equal(computeQuotaStatus(1, 3), 'safe');
    assert.equal(computeQuotaStatus(2, 3), 'warning');
    assert.equal(computeQuotaStatus(3, 3), 'at_limit');
    assert.equal(computeQuotaStatus(4, 3), 'exceeded');

    const now = new Date(2027, 0, 20, 12, 0, 0).getTime();
    const item = makeItem({
      periodType: 'weekly',
      limit: 2,
      createdAt: new Date(2027, 0, 4, 9, 0, 0).getTime(),
    });

    const logs: QuotaLog[] = [
      { id: '1', itemId: 'item_1', timestamp: new Date(2027, 0, 5, 12, 0).getTime(), isOverLimit: false },
      { id: '2', itemId: 'item_1', timestamp: new Date(2027, 0, 6, 12, 0).getTime(), isOverLimit: false },
      { id: '3', itemId: 'item_1', timestamp: new Date(2027, 0, 7, 12, 0).getTime(), isOverLimit: true },
      { id: '4', itemId: 'item_1', timestamp: new Date(2027, 0, 12, 12, 0).getTime(), isOverLimit: false },
      { id: '5', itemId: 'item_1', timestamp: new Date(2027, 0, 19, 12, 0).getTime(), isOverLimit: false },
      { id: '6', itemId: 'item_1', timestamp: new Date(2027, 0, 20, 11, 0).getTime(), isOverLimit: false },
    ];

    const analytics = computeItemAnalytics(item, logs, now, 6);
    assert.equal(analytics.current.count, 2);
    assert.equal(analytics.current.status, 'at_limit');
    assert.equal(analytics.compliantPeriods, 2);
    assert.equal(analytics.exceededPeriods, 1);
    assert.equal(analytics.complianceRate, 67);
    assert.equal(analytics.streak, 2);
  });

  it('formats countdown text cleanly', () => {
    const now = new Date(2027, 0, 1, 10, 0, 0).getTime();
    const end2d = now + (2 * 24 + 5) * 3600 * 1000;
    assert.equal(formatCountdown(end2d, now), '2 天 5 小时后重置');
    const end3h = now + (3 * 60 + 15) * 60 * 1000;
    assert.equal(formatCountdown(end3h, now), '3 小时 15 分钟后重置');
  });
});
