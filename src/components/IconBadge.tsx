import type { ComponentType } from 'react';
import {
  CakeSlice,
  Coffee,
  CupSoda,
  Flame,
  Gamepad2,
  ShoppingBag,
  Sparkles,
  Tv,
  Utensils,
  Wine,
} from 'lucide-react';
import type { QuotaColorKey, QuotaIconKey } from '../types';

export const ICON_MAP: Record<QuotaIconKey, ComponentType<{ className?: string }>> = {
  utensils: Utensils,
  coffee: Coffee,
  'cup-soda': CupSoda,
  cake: CakeSlice,
  'shopping-bag': ShoppingBag,
  gamepad: Gamepad2,
  wine: Wine,
  tv: Tv,
  flame: Flame,
  sparkles: Sparkles,
};

export const ICON_OPTIONS: { key: QuotaIconKey; label: string }[] = [
  { key: 'utensils', label: '外卖' },
  { key: 'coffee', label: '咖啡' },
  { key: 'cup-soda', label: '奶茶' },
  { key: 'cake', label: '甜点' },
  { key: 'shopping-bag', label: '消费' },
  { key: 'gamepad', label: '游戏' },
  { key: 'wine', label: '饮酒' },
  { key: 'tv', label: '刷剧' },
  { key: 'flame', label: '宵夜' },
  { key: 'sparkles', label: '其他' },
];

export const COLOR_STYLES: Record<
  QuotaColorKey,
  {
    label: string;
    softBg: string;
    text: string;
    solidBg: string;
    ring: string;
    dot: string;
  }
> = {
  emerald: {
    label: '青绿',
    softBg: 'bg-emerald-50',
    text: 'text-emerald-600',
    solidBg: 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800',
    ring: 'ring-emerald-500',
    dot: 'bg-emerald-500',
  },
  orange: {
    label: '暖橙',
    softBg: 'bg-orange-50',
    text: 'text-orange-600',
    solidBg: 'bg-orange-500 hover:bg-orange-600 active:bg-orange-700',
    ring: 'ring-orange-500',
    dot: 'bg-orange-500',
  },
  amber: {
    label: '焦糖',
    softBg: 'bg-amber-50',
    text: 'text-amber-700',
    solidBg: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800',
    ring: 'ring-amber-500',
    dot: 'bg-amber-500',
  },
  sky: {
    label: '晴蓝',
    softBg: 'bg-sky-50',
    text: 'text-sky-600',
    solidBg: 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800',
    ring: 'ring-sky-500',
    dot: 'bg-sky-500',
  },
  violet: {
    label: '靛紫',
    softBg: 'bg-violet-50',
    text: 'text-violet-600',
    solidBg: 'bg-violet-600 hover:bg-violet-700 active:bg-violet-800',
    ring: 'ring-violet-500',
    dot: 'bg-violet-500',
  },
  rose: {
    label: '莓红',
    softBg: 'bg-rose-50',
    text: 'text-rose-600',
    solidBg: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800',
    ring: 'ring-rose-500',
    dot: 'bg-rose-500',
  },
};

export const COLOR_OPTIONS: QuotaColorKey[] = [
  'orange',
  'amber',
  'emerald',
  'sky',
  'violet',
  'rose',
];

interface IconBadgeProps {
  icon: QuotaIconKey;
  color: QuotaColorKey;
  size?: 'sm' | 'md' | 'lg';
}

export function IconBadge({ icon, color, size = 'md' }: IconBadgeProps) {
  const Icon = ICON_MAP[icon] ?? Sparkles;
  const palette = COLOR_STYLES[color] ?? COLOR_STYLES.emerald;
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-12 w-12 rounded-2xl'
        : 'h-11 w-11 rounded-xl';
  const iconClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${sizeClass} ${palette.softBg} ${palette.text}`}
    >
      <Icon className={iconClass} />
    </div>
  );
}
