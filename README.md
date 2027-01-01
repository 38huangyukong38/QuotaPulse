# 限额记 · QuotaPulse

轻量级周期限额记录 Android App（React + TypeScript + Tailwind CSS + Capacitor），专为「每周外卖、咖啡、奶茶等消费/习惯次数克制」设计。

## 核心功能

- **多周期自动重置**：支持每日、每周（可选周一 / 周日 0 点重置）、每月、以及自定义每 N 天周期，实时显示距离下次重置倒计时。
- **双模式触顶控制（按项目独立配置）**：
  - **硬锁定**：达到上限后锁死 `+1` 按钮并触发震动拦截，强力克制。
  - **软提醒**：触达上限后弹窗预警，支持填写超标原因并在二次确认后记录为 `超标 +N`。
- **一键 `+1` 与即时撤销**：点击即记，支持 4 秒内一键撤销及进入卡片查看/删改单条记录与备注。
- **历史周期与达标统计**：交互式周期柱状图（带上限虚线参考线），点击柱子即可查看该周期明细、达标率、连续达标周期数与平均值。
- **离线存储与备份**：纯本地存储，无需联网或后端；支持 JSON 备份导出/导入及一键载入 4 周演示数据。

## 开发与预览

```bash
# 本地启动开发服务器（手机与电脑同局域网时可直接访问）
npm run dev

# 运行周期引擎单元测试
npm test

# 构建前端并同步到 Android 原生工程
npm run cap:sync
```

## 打包 Android APK

本仓库已包含完整的 `android/` 原生工程，两种方式均可产出可安装的 `.apk`：

### 方式一：本地 Android Studio / Gradle 打包
1. 安装 [Android Studio](https://developer.android.com/studio)（内置 JDK 与 Android SDK）。
2. 执行 `npm run cap:sync` 同步最新代码。
3. 执行 `npm run cap:open` 在 Android Studio 中打开 `android/` 目录，点击菜单 **Build → Build Bundle(s) / APK(s) → Build APK(s)**。
4. 生成的安装包位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

### 方式二：GitHub Actions 云端自动构建（无需本地装 JDK / Android SDK）
将本项目推送到 GitHub 仓库后，在 **Actions → Build Android APK** 中手动触发或推送即自动编译，构建完成后直接下载 `quota-pulse-debug-apk` 压缩包内的 APK 安装到安卓手机即可。
