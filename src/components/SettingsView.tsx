import { useRef, useState } from 'react';
import {
  Calendar,
  Database,
  Download,
  RefreshCw,
  Smartphone,
  Sparkles,
  Upload,
  Vibrate,
} from 'lucide-react';
import type { AppData, AppSettings } from '../types';
import { exportAppDataJson, parseImportedJson } from '../lib/storage';

interface SettingsViewProps {
  data: AppData;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportData: (next: AppData) => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  data,
  onUpdateSettings,
  onImportData,
  onLoadDemo,
  onResetAll,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmAction, setConfirmAction] = useState<'demo' | 'reset' | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const handleExport = async () => {
    const json = exportAppDataJson(data);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `quotapulse-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('已导出本地 JSON 备份文件');
    } catch {
      try {
        await navigator.clipboard.writeText(json);
        onNotify('已将备份 JSON 复制到剪贴板');
      } catch {
        onNotify('导出失败，请重试');
      }
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = parseImportedJson(String(reader.result ?? ''));
        onImportData(next);
        onNotify(`导入成功：${next.items.length} 个项目，${next.logs.length} 条记录`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : '导入失败，请检查文件格式');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    try {
      const next = parseImportedJson(pasteText);
      onImportData(next);
      setPasteModalOpen(false);
      setPasteText('');
      onNotify(`恢复成功：${next.items.length} 个项目，${next.logs.length} 条记录`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'JSON 格式有误');
    }
  };

  return (
    <div className="space-y-4">
      {/* Preferences */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          交互与偏好
        </h3>

        <div className="mt-3 divide-y divide-slate-100">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Vibrate className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">震动触觉反馈</div>
                <div className="text-xs text-slate-500">
                  点击 +1、触达上限或硬锁定时触发手机震动
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.settings.hapticsEnabled}
              onClick={() =>
                onUpdateSettings({ hapticsEnabled: !data.settings.hapticsEnabled })
              }
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                data.settings.hapticsEnabled ? 'bg-slate-900' : 'bg-slate-200'
              }`}
            >
              <span
                className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                  data.settings.hapticsEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">默认周起始日</div>
                <div className="text-xs text-slate-500">新建「每周」项目时的默认重置日</div>
              </div>
            </div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {[
                { v: 1 as const, label: '周一' },
                { v: 0 as const, label: '周日' },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultWeekStartsOn: opt.v })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    data.settings.defaultWeekStartsOn === opt.v
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Data backup & demo */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            离线数据与备份
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            <Database className="h-3 w-3" />
            {data.items.length} 项目 · {data.logs.length} 记录
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              <Download className="h-4 w-4" />
              导出备份 JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              <Upload className="h-4 w-4" />
              从文件恢复
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white text-xs font-medium text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            粘贴 JSON 文本恢复（适合手机端无文件选择场景）
          </button>

          <div className="border-t border-slate-100 pt-2.5 space-y-2">
            {confirmAction === 'demo' ? (
              <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-amber-800">
                  载入 4 周演示数据将覆盖当前记录，继续？
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadDemo();
                      setConfirmAction(null);
                    }}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    载入
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('demo')}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                载入 4 周演示数据（预览统计图表）
              </button>
            )}

            {confirmAction === 'reset' ? (
              <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-rose-700">
                  清空所有历史记录并恢复默认模板？
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmAction(null);
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    重置
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('reset')}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                重置为初始状态
              </button>
            )}
          </div>
        </div>
      </div>

      {/* About card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">限额记 · QuotaPulse</div>
            <div className="text-xs text-slate-500">
              v1.0.0 · 纯本地离线存储，数据仅保存在你的设备中
            </div>
          </div>
        </div>
      </div>

      {/* Paste JSON modal */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 sm:items-center sm:p-4"
          onClick={() => setPasteModalOpen(false)}
        >
          <div
            className="animate-sheet-up pb-safe w-full max-w-md rounded-t-3xl bg-white p-5 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">粘贴 JSON 恢复数据</h3>
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              placeholder='{"version": 1, "items": [...], "logs": [...]}'
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="h-10 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!pasteText.trim()}
                className="h-10 rounded-xl bg-slate-900 text-xs font-semibold text-white disabled:opacity-40"
              >
                确认恢复
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
