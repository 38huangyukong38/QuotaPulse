import { useState } from 'react';
import { Lock, Minus, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import type {
  LimitMode,
  PeriodType,
  QuotaColorKey,
  QuotaIconKey,
  QuotaItem,
} from '../types';
import { COLOR_OPTIONS, COLOR_STYLES, ICON_MAP, ICON_OPTIONS } from './IconBadge';

interface ItemFormSheetProps {
  initialItem?: QuotaItem;
  defaultWeekStartsOn: 1 | 0;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    icon: QuotaIconKey;
    color: QuotaColorKey;
    periodType: PeriodType;
    customDays?: number;
    weekStartsOn: 1 | 0;
    limit: number;
    limitMode: LimitMode;
  }) => void;
  onDelete?: (itemId: string) => void;
}

const QUICK_PRESETS: {
  name: string;
  icon: QuotaIconKey;
  color: QuotaColorKey;
  periodType: PeriodType;
  limit: number;
}[] = [
  { name: '外卖', icon: 'utensils', color: 'orange', periodType: 'weekly', limit: 3 },
  { name: '咖啡', icon: 'coffee', color: 'amber', periodType: 'weekly', limit: 4 },
  { name: '奶茶', icon: 'cup-soda', color: 'rose', periodType: 'monthly', limit: 4 },
  { name: '宵夜', icon: 'flame', color: 'violet', periodType: 'weekly', limit: 1 },
  { name: '甜点', icon: 'cake', color: 'emerald', periodType: 'weekly', limit: 2 },
];

const PERIOD_OPTIONS: { value: PeriodType; label: string }[] = [
  { value: 'daily', label: '每日' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
  { value: 'custom', label: '自定义' },
];

export function ItemFormSheet({
  initialItem,
  defaultWeekStartsOn,
  onClose,
  onSave,
  onDelete,
}: ItemFormSheetProps) {
  const [name, setName] = useState(initialItem?.name ?? '');
  const [icon, setIcon] = useState<QuotaIconKey>(initialItem?.icon ?? 'utensils');
  const [color, setColor] = useState<QuotaColorKey>(initialItem?.color ?? 'orange');
  const [periodType, setPeriodType] = useState<PeriodType>(
    initialItem?.periodType ?? 'weekly'
  );
  const [customDays, setCustomDays] = useState<number>(initialItem?.customDays ?? 3);
  const [weekStartsOn, setWeekStartsOn] = useState<1 | 0>(
    initialItem?.weekStartsOn ?? defaultWeekStartsOn
  );
  const [limit, setLimit] = useState<number>(initialItem?.limit ?? 3);
  const [limitMode, setLimitMode] = useState<LimitMode>(
    initialItem?.limitMode ?? 'soft'
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isEditing = Boolean(initialItem);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      name: trimmed,
      icon,
      color,
      periodType,
      customDays: periodType === 'custom' ? Math.max(1, customDays) : undefined,
      weekStartsOn,
      limit: Math.max(1, Math.min(999, limit)),
      limitMode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {isEditing ? '编辑限额项目' : '新建限额项目'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Quick presets when creating */}
          {!isEditing && (
            <div>
              <span className="text-xs font-medium text-slate-500">快捷模板</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setName(p.name);
                      setIcon(p.icon);
                      setColor(p.color);
                      setPeriodType(p.periodType);
                      setLimit(p.limit);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                  >
                    {p.name} · {p.periodType === 'weekly' ? '周' : '月'}限{p.limit}次
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Name input */}
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              项目名称
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              required
              placeholder="例如：外卖、咖啡、奶茶..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Period selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              统计周期
            </label>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1">
              {PERIOD_OPTIONS.map((opt) => {
                const active = periodType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPeriodType(opt.value)}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {periodType === 'weekly' && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2">
                <span className="text-xs text-slate-600">每周重置时间</span>
                <div className="flex gap-1.5">
                  {[
                    { value: 1 as const, label: '周一 0 点' },
                    { value: 0 as const, label: '周日 0 点' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWeekStartsOn(opt.value)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        weekStartsOn === opt.value
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {periodType === 'custom' && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2">
                <span className="text-xs text-slate-600">周期天数</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomDays((d) => Math.max(1, d - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 ring-1 ring-slate-200"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-12 text-center text-sm font-bold tabular-nums text-slate-900">
                    {customDays} 天
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomDays((d) => Math.min(365, d + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 ring-1 ring-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Limit stepper */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 py-3">
            <div>
              <div className="text-xs font-semibold text-slate-700">周期上限次数</div>
              <div className="text-[11px] text-slate-500">
                每个周期内允许的最多次数
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setLimit((v) => Math.max(1, v - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min={1}
                max={999}
                value={limit}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) setLimit(Math.max(1, Math.min(999, val)));
                }}
                className="w-14 rounded-xl border border-slate-200 bg-white py-1.5 text-center text-base font-bold tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setLimit((v) => Math.min(999, v + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Limit mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              触达上限后的处理方式
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLimitMode('hard')}
                className={`rounded-2xl border p-3 text-left transition ${
                  limitMode === 'hard'
                    ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Lock className="h-4 w-4" />
                  硬锁定
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  到达上限后锁死按钮，无法再 +1，强力克制
                </p>
              </button>

              <button
                type="button"
                onClick={() => setLimitMode('soft')}
                className={`rounded-2xl border p-3 text-left transition ${
                  limitMode === 'soft'
                    ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  软提醒
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  弹窗提示超标，二次确认后仍可记录超额次数
                </p>
              </button>
            </div>
          </div>

          {/* Icon & Color pickers */}
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              图标与主题色
            </label>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {ICON_OPTIONS.map((opt) => {
                const IconComp = ICON_MAP[opt.key];
                const selected = icon === opt.key;
                const activeStyle = COLOR_STYLES[color];
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIcon(opt.key)}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] transition ${
                      selected
                        ? `${activeStyle.softBg} ${activeStyle.text} border-current font-semibold`
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <IconComp className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              {COLOR_OPTIONS.map((cKey) => {
                const st = COLOR_STYLES[cKey];
                const selected = color === cKey;
                return (
                  <button
                    key={cKey}
                    type="button"
                    onClick={() => setColor(cKey)}
                    aria-label={st.label}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                      selected ? `ring-2 ring-offset-2 ${st.ring}` : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span className={`h-6 w-6 rounded-full ${st.dot}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit & optional delete */}
          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={!name.trim()}
              className="h-12 w-full rounded-2xl bg-slate-900 text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-40"
            >
              {isEditing ? '保存修改' : '创建限额项目'}
            </button>

            {isEditing && initialItem && onDelete && (
              <div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    删除此项目及其历史记录
                  </button>
                ) : (
                  <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-rose-700">
                      确定永久删除「{initialItem.name}」？
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(initialItem.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        确认删除
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
