# Design Tokens 设计令牌规范

> 本项目的颜色、字号、行高、间距、圆角、触控热区、动效曲线与 Z-Index 全部集中定义在 `src/styles/tokens.css`，采用 **语义 CSS Variables + Tailwind CSS v4 `@theme inline`** 双层映射，后续开发**必须统一消费 Token，严禁散落硬编码**。

---

## 1. 全局参数化 `rem` 与容器宽度

参考 Ray 站（`raybet02.com`）的纯 CSS `rem + vmin + clamp` 方案，将其完全变量化并把**根字号上限与容器最大宽度解耦**。为与 **Tailwind CSS v4** 及 **Konsta UI v5** 等现成组件库 100% 原生兼容（避免第三方组件尺寸被压小），基准根字号采用标准 **`16`**，封顶 **`19.2px`**（保持与 `10px ~ 12px` 完全一致的 **`1.0x ~ 1.2x`** 缩放倍率）：

```css
:root {
  /* 1) 核心设计参数（无单位） */
  --design-width: 393;       /* 移动端设计基准宽度 (iPhone 15/16) */
  --rem-base: 16;            /* 基准根字号：393px 下 1rem = 16px（原生对齐 Tailwind v4 / Konsta） */
  --rem-max-px: 19.2;        /* 根字号封顶（1.2x）：与容器宽度解耦，避免大屏阅读过度膨胀 */
  --app-max-width: 672;      /* 页面最大宽度：与 Ray 站保持一致 (672px) */

  /* 2) 自动推导变量 */
  --rem-scale: calc(var(--rem-base) / var(--design-width));
  --rem-min: calc(var(--rem-base) * 1px);
  --rem-max: calc(var(--rem-max-px) * 1px);
  --vw-max: calc(var(--app-max-width) * 1px);

  /* 3) 正文阅读字号独立倍率：小 0.92 | 标准 1 | 大 1.08 | 特大 1.16 */
  --reading-scale: 1;
  --reading-max-width: 38.75rem; /* 393px 下约 620px */
}

html {
  font-size: clamp(
    var(--rem-min),
    calc(100vmin * var(--rem-scale)),
    var(--rem-max)
  );
  touch-action: manipulation;
  height: 100%;
}

body {
  min-width: 320px;
  max-width: var(--vw-max);
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  overscroll-behavior: none;
}

/* 横屏仅限制容器宽度，不改变根字号（根字号已由 vmin 取短边保护） */
@media (orientation: landscape) {
  :root {
    --vw-max: min(100vh, calc(var(--app-max-width) * 1px));
  }
}
```

### 实际缩放表（对比）

| 视口短边 | `1rem` | `0.9375rem` 正文 | `2.75rem` 按钮 | 说明 |
| ---: | ---: | ---: | ---: | --- |
| 320px ~ 393px | `16.00px` | `15.0px` | `44.0px` | `1.0x` 保底不继续缩小 |
| 430px (Pro Max) | `17.51px` | `16.4px` | `48.1px` | 随屏宽温和放大 (`1.094x`) |
| 472px+ (平板/桌面) | `19.20px` | `18.0px` | `52.8px` | 根字号封顶 `19.2px` (`1.2x`)，容器最宽 `672px` 居中 |

---

## 2. Tailwind CSS v4 `@theme inline` 与 Konsta UI v5 对齐规则

本项目**不使用 `postcss-pxtorem`**。因为采用标准 `1rem = 16px` 基准，Tailwind CSS v4 默认间距（`--spacing: 0.25rem`，即 `p-4 = 1rem = 16px`）与 **Konsta UI v5**（`@import "konsta/vue/theme.css"`）内置尺寸无需二次换算即可直接按 `1.0x ~ 1.2x` 等比例缩放。

为让 Tailwind v4 工具类无缝消费运行时日/夜间动态变量，语义 Token **必须使用 `@theme inline`**（确保编译后引用运行时 `var(--...)` 而非静态字面量）：

```css
@import "tailwindcss";
@import "konsta/vue/theme.css";

@theme inline {
  /* 颜色映射 */
  --color-canvas: var(--color-canvas);
  --color-surface: var(--color-surface);
  --color-surface-elevated: var(--color-surface-elevated);
  --color-surface-subtle: var(--color-surface-subtle);
  --color-ink: var(--color-ink);
  --color-ink-secondary: var(--color-ink-secondary);
  --color-ink-tertiary: var(--color-ink-tertiary);
  --color-ink-read: var(--color-ink-read);
  --color-accent: var(--color-accent);
  --color-accent-soft: var(--color-accent-soft);
  --color-border: var(--color-border);
  --color-danger: var(--color-danger);
  --color-success: var(--color-success);

  /* 语义字号与默认行高映射（393px 下对应 11 / 12 / 14 / 15 / 16 / 18 / 22px） */
  --text-2xs: 0.6875rem;
  --text-2xs--line-height: 0.9375rem;
  --text-xs: 0.75rem;
  --text-xs--line-height: 1rem;
  --text-sm: 0.875rem;
  --text-sm--line-height: 1.25rem;
  --text-base: 0.9375rem;
  --text-base--line-height: 1.375rem;
  --text-md: 1rem;
  --text-md--line-height: 1.625rem;
  --text-lg: 1.125rem;
  --text-lg--line-height: 1.5625rem;
  --text-xl: 1.375rem;
  --text-xl--line-height: 1.8125rem;

  /* 圆角映射（393px 下对应 6 / 10 / 14 / 20 / 28px） */
  --radius-xs: 0.375rem;
  --radius-sm: 0.625rem;
  --radius-md: 0.875rem;
  --radius-lg: 1.25rem;
  --radius-sheet: 1.75rem;
  --radius-pill: 9999px;
}
```

---

## 3. 颜色 Token（日间 / 夜间）

| Token | 日间 (`data-theme="light"`) | 夜间 (`data-theme="dark"`) | 用途 |
| --- | --- | --- | --- |
| `--color-shell-outer` | `#E5E5EA` | `#0B0B0D` | 宽屏 (`>=672px`) 两侧外围衬底色 |
| `--color-canvas` | `#F2F2F7` | `#000000` | 应用页面底层画布（iOS Grouped） |
| `--color-surface` | `#FFFFFF` | `#1C1C1E` | 帖子卡片、详情正文、大 Sheet 主体底色 |
| `--color-surface-elevated` | `#FFFFFF` | `#2C2C2E` | 代码块、引用块、二级容器 |
| `--color-surface-subtle` | `#EBEBF0` | `#242426` | 节点标签、骨架屏、轻徽章底色 |
| `--color-ink` | `#111113` | `#F5F5F7` | 主标题、正文文字 |
| `--color-ink-secondary` | `#52525B` | `#A1A1AA` | 用户名、摘要、辅助文字 |
| `--color-ink-tertiary` | `#6E6E73` | `#8E8E93` | 时间戳、楼层号（保证对比度不发糊） |
| `--color-ink-read` | `#6B6B74` | `#8E8E96` | 已读帖子标题降权色（维持清晰可读） |
| `--color-accent` | `#007AFF` | `#0A84FF` | iOS 系统强调色（链接、OP 标签、激活态） |
| `--color-accent-soft` | `rgba(0, 122, 255, 0.12)` | `rgba(10, 132, 255, 0.20)` | 强调色浅底 |
| `--color-border` | `rgba(60, 60, 67, 0.12)` | `rgba(255, 255, 255, 0.12)` | 常规分割线 |
| `--color-border-strong` | `rgba(60, 60, 67, 0.22)` | `rgba(255, 255, 255, 0.20)` | 强调边框 |
| `--color-focus-ring` | `rgba(0, 122, 255, 0.45)` | `rgba(10, 132, 255, 0.55)` | `:focus-visible` 焦点环 |
| `--color-scrim` | `rgba(0, 0, 0, 0.28)` | `rgba(0, 0, 0, 0.56)` | 侧滑底层压暗幕 / Sheet 遮罩 |
| `--color-danger` | `#FF3B30` | `#FF453A` | 清空数据、错误提示 |
| `--color-success` | `#34C759` | `#30D158` | Token 校验成功、收藏成功 |

---

## 4. Liquid Glass 材质与降级 Token（仅限悬浮控制层）

| Token | 日间 | 夜间 | 说明 |
| --- | --- | --- | --- |
| `--glass-bg` | `rgba(255, 255, 255, 0.72)` | `rgba(38, 38, 42, 0.72)` | 玻璃主填充 |
| `--glass-bg-active` | `rgba(255, 255, 255, 0.88)` | `rgba(255, 255, 255, 0.14)` | Tabbar 滑动激活胶囊 |
| `--glass-fallback-bg` | `#F9F9FB` | `#242428` | 不支持 `backdrop-filter` 时的纯色降级底 |
| `--glass-border` | `rgba(255, 255, 255, 0.65)` | `rgba(255, 255, 255, 0.16)` | 外圈轻描边 |
| `--glass-specular` | `inset 0 1px 0.5px rgba(255, 255, 255, 0.85)` | `inset 0 1px 0.5px rgba(255, 255, 255, 0.22)` | 顶部内高光 |
| `--glass-shadow` | `0 8px 28px rgba(15, 23, 42, 0.10), 0 1px 3px rgba(15, 23, 42, 0.06)` | `0 10px 30px rgba(0, 0, 0, 0.45), 0 1px 3px rgba(0, 0, 0, 0.30)` | 悬浮环境投影 |
| `--glass-blur` | `blur(22px) saturate(185%)` | `blur(22px) saturate(185%)` | Safari 兼容高斯模糊 |

---

## 5. 字体、排版与交互尺寸 Token

- `--font-sans`: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif`
- `--font-display`: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif`
- `--font-mono`: `"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- `--leading-tight: 1.35`（卡片标题、导航标题）
- `--leading-body: 1.65`（帖子正文与长回复行高）
- `--tap-min: 2.75rem`（iOS HIG 最小触控热区 44pt，393px 下 44px）
- `--tabbar-height: 3.625rem`（底部悬浮胶囊总高度基准，393px 下 58px）
- `--header-btn-size: 2.75rem`（顶部圆形玻璃按钮尺寸，393px 下 44px）

---

## 6. 动效曲线与 Z-Index 层级 Token

### 动效曲线
- `--ease-ios-nav: cubic-bezier(0.32, 0.72, 0, 1)`（页面推入/退栈、Sheet 开关）
- `--ease-ios-spring: cubic-bezier(0.22, 1, 0.36, 1)`（胶囊切换、按压回弹）
- `--ease-out-fast: cubic-bezier(0.2, 0, 0, 1)`（轻量状态过渡）
- `--dur-nav: 340ms` / `--dur-sheet: 320ms` / `--dur-fast: 180ms`

### Z-Index 层级（集中管控）
- `--z-base: 1`（普通页面内容）
- `--z-stack-under: 10`（页面栈底层页）
- `--z-stack-active: 20`（页面栈当前活动页）
- `--z-floating-chrome: 40`（壳层悬浮玻璃按钮、底部胶囊 Tabbar）
- `--z-sheet-backdrop: 60`（弹窗遮罩幕）
- `--z-sheet: 70`（对话抽屉 / 设置 Sheet）
- `--z-lightbox: 80`（PhotoSwipe 大图预览）
- `--z-toast: 90`（轻量提示、PWA 更新通知条）
