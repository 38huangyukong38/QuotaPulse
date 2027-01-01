import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Plus,
  RotateCcw,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import type {
  AppData,
  AppSettings,
  LimitMode,
  PeriodBucket,
  PeriodType,
  QuotaColorKey,
  QuotaIconKey,
  QuotaItem,
  QuotaLog,
} from './types';
import {
  buildPeriodBucket,
  getPeriodWindow,
  startOfLocalDay,
} from './lib/period';
import {
  createDemoData,
  createStarterData,
  generateId,
  loadAppData,
  saveAppData,
} from './lib/storage';
import {
  initNativeChrome,
  triggerBlockedHaptic,
  triggerTapHaptic,
  triggerUndoHaptic,
  triggerWarningHaptic,
} from './lib/haptics';
import { QuotaCard } from './components/QuotaCard';
import { ItemFormSheet } from './components/ItemFormSheet';
import {
  RecordLogSheet,
  type RecordSubmitPayload,
} from './components/RecordLogSheet';
import { ItemDetailSheet } from './components/ItemDetailSheet';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { PhotoLightbox } from './components/PhotoLightbox';
import {
  clearAllPhotos,
  deletePhoto,
  deletePhotos,
  savePhoto,
} from './lib/photoStore';

type ActiveTab = 'home' | 'analytics' | 'settings';
type PeriodFilter = 'all' | PeriodType;

interface ToastState {
  id: number;
  message: string;
  tone: 'default' | 'warning' | 'danger';
  undoLogId?: string;
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Modals & sheets
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QuotaItem | undefined>(undefined);
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [recordTarget, setRecordTarget] = useState<{
    item: QuotaItem;
    bucket: PeriodBucket;
  } | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; caption?: string } | null>(
    null
  );

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    void initNativeChrome();
  }, []);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Update clock every 30s so countdowns and period rollovers stay accurate automatically
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const showToast = (
    message: string,
    tone: ToastState['tone'] = 'default',
    undoLogId?: string
  ) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone, undoLogId });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undoLogId ? 4200 : 2800);
  };

  // Current period buckets per item
  const currentBuckets = useMemo(() => {
    const map = new Map<string, PeriodBucket>();
    for (const item of data.items) {
      const win = getPeriodWindow(item, nowMs, 0);
      const itemLogs = data.logs.filter((l) => l.itemId === item.id);
      map.set(item.id, buildPeriodBucket(win, item.limit, itemLogs));
    }
    return map;
  }, [data.items, data.logs, nowMs]);

  const homeSummary = useMemo(() => {
    let exceeded = 0;
    let atLimit = 0;
    for (const item of data.items) {
      const b = currentBuckets.get(item.id);
      if (!b) continue;
      if (b.status === 'exceeded') exceeded++;
      else if (b.status === 'at_limit') atLimit++;
    }
    return { total: data.items.length, exceeded, atLimit };
  }, [data.items, currentBuckets]);

  const filteredItems = useMemo(() => {
    if (periodFilter === 'all') return data.items;
    return data.items.filter((i) => i.periodType === periodFilter);
  }, [data.items, periodFilter]);

  const commitLog = async (item: QuotaItem, payload: RecordSubmitPayload) => {
    const targetWindow = getPeriodWindow(item, payload.timestamp, 0);
    const existingInTargetPeriod = data.logs.filter(
      (l) =>
        l.itemId === item.id &&
        l.timestamp >= targetWindow.start &&
        l.timestamp < targetWindow.end
    ).length;
    const isOverLimit = existingInTargetPeriod >= item.limit;

    let photoId: string | undefined;
    if (payload.photoDataUrl) {
      photoId = generateId('photo');
      await savePhoto(photoId, payload.photoDataUrl);
    }

    const newLog: QuotaLog = {
      id: generateId('log'),
      itemId: item.id,
      timestamp: payload.timestamp,
      isOverLimit,
      note: payload.note,
      amount: payload.amount,
      photoId,
    };

    setNowMs(Date.now());
    setData((prev) => ({
      ...prev,
      logs: [newLog, ...prev.logs].sort((a, b) => b.timestamp - a.timestamp),
    }));

    const nextCount = existingInTargetPeriod + 1;
    const photoTag = photoId ? '（含照片）' : '';
    if (isOverLimit) {
      void triggerWarningHaptic(data.settings.hapticsEnabled);
      showToast(
        `已记录「${item.name}」${nextCount}/${item.limit}（超标 +${nextCount - item.limit}）${photoTag}`,
        'danger',
        newLog.id
      );
    } else if (nextCount === item.limit) {
      void triggerWarningHaptic(data.settings.hapticsEnabled);
      showToast(
        `「${item.name}」已达本周期上限 (${nextCount}/${item.limit})${photoTag}`,
        'warning',
        newLog.id
      );
    } else {
      void triggerTapHaptic(data.settings.hapticsEnabled);
      showToast(
        `已记录「${item.name}」+1（${nextCount}/${item.limit}）${photoTag}`,
        'default',
        newLog.id
      );
    }
  };

  const handleIncrement = (item: QuotaItem, bucket: PeriodBucket) => {
    if (bucket.count >= item.limit && item.limitMode === 'hard') {
      handleHardBlocked(item, bucket);
      return;
    }
    if (bucket.count >= item.limit) {
      void triggerWarningHaptic(data.settings.hapticsEnabled);
    } else {
      void triggerTapHaptic(data.settings.hapticsEnabled);
    }
    setRecordTarget({ item, bucket });
  };

  const handleHardBlocked = (item: QuotaItem, bucket: PeriodBucket) => {
    void triggerBlockedHaptic(data.settings.hapticsEnabled);
    showToast(
      `「${item.name}」已达上限 (${bucket.count}/${bucket.limit})，硬锁定已拦截`,
      'danger'
    );
  };

  const handleDeleteLog = (logId: string) => {
    void triggerUndoHaptic(data.settings.hapticsEnabled);
    const target = data.logs.find((l) => l.id === logId);
    if (target?.photoId) {
      void deletePhoto(target.photoId);
    }
    setData((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
    showToast('已撤销该条记录', 'default');
  };

  const handleUpdateLogNote = (logId: string, note: string) => {
    setData((prev) => ({
      ...prev,
      logs: prev.logs.map((l) =>
        l.id === logId ? { ...l, note: note || undefined } : l
      ),
    }));
    showToast('备注已更新', 'default');
  };

  const handleSaveItem = (payload: {
    name: string;
    icon: QuotaIconKey;
    color: QuotaColorKey;
    periodType: PeriodType;
    customDays?: number;
    weekStartsOn: 1 | 0;
    limit: number;
    limitMode: LimitMode;
  }) => {
    if (editingItem) {
      setData((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === editingItem.id ? { ...it, ...payload } : it
        ),
      }));
      showToast(`已更新「${payload.name}」`, 'default');
    } else {
      const now = Date.now();
      const newItem: QuotaItem = {
        id: generateId('item'),
        ...payload,
        createdAt: now,
        anchorDate: startOfLocalDay(now).getTime(),
      };
      setData((prev) => ({
        ...prev,
        items: [...prev.items, newItem],
      }));
      showToast(`已创建「${payload.name}」`, 'default');
    }
    setFormOpen(false);
    setEditingItem(undefined);
  };

  const handleDeleteItem = (itemId: string) => {
    const target = data.items.find((i) => i.id === itemId);
    const photoIds = data.logs
      .filter((l) => l.itemId === itemId && l.photoId)
      .map((l) => l.photoId as string);
    if (photoIds.length > 0) {
      void deletePhotos(photoIds);
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
      logs: prev.logs.filter((l) => l.itemId !== itemId),
    }));
    setFormOpen(false);
    setEditingItem(undefined);
    if (detailItemId === itemId) setDetailItemId(null);
    showToast(`已删除「${target?.name ?? '项目'}」`, 'default');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const detailItem = detailItemId
    ? data.items.find((i) => i.id === detailItemId)
    : undefined;
  const detailBucket = detailItem ? currentBuckets.get(detailItem.id) : undefined;

  const todayFormatted = useMemo(() => {
    const d = new Date(nowMs);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 · ${weekdays[d.getDay()]}`;
  }, [nowMs]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-[#F6F7F9]">
      {/* Top Header */}
      <header className="pt-safe sticky top-0 z-20 bg-[#F6F7F9]/90 px-4 pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="text-xs font-medium text-slate-400">{todayFormatted}</p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {activeTab === 'home'
                ? '限额记'
                : activeTab === 'analytics'
                  ? '历史与统计'
                  : '设置与备份'}
            </h1>
          </div>

          {activeTab === 'home' && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(undefined);
                setFormOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm transition active:scale-95"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              新建限额
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pb-28">
        {activeTab === 'home' && (
          <div className="space-y-4">
            {/* Compact Status Banner */}
            {data.items.length > 0 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_6px_rgba(15,23,42,0.03)]">
                <div className="flex items-center gap-2.5">
                  {homeSummary.exceeded > 0 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      {homeSummary.exceeded > 0
                        ? `当前有 ${homeSummary.exceeded} 项已超标`
                        : homeSummary.atLimit > 0
                          ? `全部达标，${homeSummary.atLimit} 项已触顶`
                          : '当前所有限额均在安全范围内'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      共追踪 {homeSummary.total} 个习惯 · 点击卡片可查看明细与撤销
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Period Filter Pills */}
            {data.items.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { key: 'all' as const, label: '全部' },
                  { key: 'daily' as const, label: '每日' },
                  { key: 'weekly' as const, label: '每周' },
                  { key: 'monthly' as const, label: '每月' },
                  { key: 'custom' as const, label: '自定义' },
                ]
                  .filter(
                    (f) =>
                      f.key === 'all' ||
                      data.items.some((i) => i.periodType === f.key)
                  )
                  .map((f) => {
                    const active = periodFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setPeriodFilter(f.key)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-500 ring-1 ring-slate-200/80 hover:text-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
              </div>
            )}

            {/* Quota Cards */}
            {filteredItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  还没有限额项目
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  点右上角「新建限额」，设置你的每周外卖或咖啡上限吧
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(undefined);
                    setFormOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  立即创建
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const bucket = currentBuckets.get(item.id);
                  if (!bucket) return null;
                  return (
                    <QuotaCard
                      key={item.id}
                      item={item}
                      bucket={bucket}
                      nowMs={nowMs}
                      onIncrement={handleIncrement}
                      onHardBlocked={handleHardBlocked}
                      onOpenDetail={(it) => setDetailItemId(it.id)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            items={data.items}
            logs={data.logs}
            nowMs={nowMs}
            onDeleteLog={handleDeleteLog}
            onPreviewPhoto={(src, caption) => setLightbox({ src, caption })}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            onUpdateSettings={handleUpdateSettings}
            onImportData={(next) => setData(next)}
            onLoadDemo={() => {
              void clearAllPhotos();
              setData(createDemoData());
              showToast('已载入 4 周演示数据，去「统计」看看吧', 'default');
            }}
            onResetAll={() => {
              void clearAllPhotos();
              setData(createStarterData());
              showToast('已重置为初始状态', 'default');
            }}
            onNotify={(msg) => showToast(msg, 'default')}
          />
        )}
      </main>

      {/* Floating Toast with optional Undo */}
      {toast && (
        <div
          key={toast.id}
          className="animate-toast-in fixed bottom-22 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
        >
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-medium text-white shadow-lg ${
              toast.tone === 'danger'
                ? 'bg-rose-600'
                : toast.tone === 'warning'
                  ? 'bg-amber-600'
                  : 'bg-slate-900'
            }`}
          >
            <span className="leading-snug">{toast.message}</span>
            {toast.undoLogId && (
              <button
                type="button"
                onClick={() => {
                  const targetId = toast.undoLogId;
                  setToast(null);
                  if (targetId) handleDeleteLog(targetId);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/30"
              >
                <RotateCcw className="h-3 w-3" />
                撤销
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-lg grid-cols-3 px-2 pt-1.5">
          {[
            { id: 'home' as const, label: '记录', icon: ClipboardList },
            { id: 'analytics' as const, label: '统计', icon: BarChart3 },
            { id: 'settings' as const, label: '设置', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition ${
                  active ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-slate-900/8' : ''
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                </div>
                <span className="text-[11px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Create / Edit Item Sheet */}
      {formOpen && (
        <ItemFormSheet
          initialItem={editingItem}
          defaultWeekStartsOn={data.settings.defaultWeekStartsOn}
          onClose={() => {
            setFormOpen(false);
            setEditingItem(undefined);
          }}
          onSave={handleSaveItem}
          onDelete={handleDeleteItem}
        />
      )}

      {/* Unified Record Confirmation Sheet (Time + Photo + Note + Amount) */}
      {recordTarget && (
        <RecordLogSheet
          item={recordTarget.item}
          bucket={recordTarget.bucket}
          onCancel={() => setRecordTarget(null)}
          onConfirm={(payload) => {
            const targetItem = recordTarget.item;
            setRecordTarget(null);
            void commitLog(targetItem, payload);
          }}
        />
      )}

      {/* Item Detail & Period Logs Sheet */}
      {detailItem && detailBucket && (
        <ItemDetailSheet
          item={detailItem}
          bucket={detailBucket}
          nowMs={nowMs}
          onClose={() => setDetailItemId(null)}
          onEditItem={(it) => {
            setDetailItemId(null);
            setEditingItem(it);
            setFormOpen(true);
          }}
          onDeleteLog={handleDeleteLog}
          onUpdateLogNote={handleUpdateLogNote}
          onPreviewPhoto={(src, caption) => setLightbox({ src, caption })}
        />
      )}

      {/* Fullscreen Photo Lightbox */}
      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          caption={lightbox.caption}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}

export default App;
