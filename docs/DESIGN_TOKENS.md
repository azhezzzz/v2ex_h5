# Design Tokens

> 本文只列 Token 数值。全部定义在 `src/styles/tokens.css`，组件只能消费语义 Token。使用规则见 [CONVENTIONS.md](./CONVENTIONS.md)。

## 1. 参数化 `rem` 与容器宽度

根字号随视口短边线性缩放，下限 `16px`、上限 `19.2px`（`1.0x ~ 1.2x`），与容器最大宽度解耦，避免大屏整体膨胀。基准 `1rem = 16px`，与 Tailwind v4 的间距基准对齐；Framework7 的主题变量映射到项目语义 Token。

```css
:root {
  --design-width: 393;   /* 设计基准宽度（iPhone 15/16） */
  --rem-base: 16;        /* 393px 下 1rem = 16px */
  --rem-max-px: 19.2;    /* 根字号上限 */
  --app-max-width: 672;  /* 页面最大宽度 */

  --rem-scale: calc(var(--rem-base) / var(--design-width));
  --rem-min: calc(var(--rem-base) * 1px);
  --rem-max: calc(var(--rem-max-px) * 1px);
  --vw-max: calc(var(--app-max-width) * 1px);

  --reading-scale: 1;             /* 0.92 | 1 | 1.08 | 1.16 */
  --reading-max-width: 38.75rem;
}

html { font-size: clamp(var(--rem-min), calc(100vmin * var(--rem-scale)), var(--rem-max)); }
body { max-width: var(--vw-max); margin: 0 auto; }

/* 横屏只收窄容器，不改根字号 */
@media (orientation: landscape) {
  :root { --vw-max: min(100vh, calc(var(--app-max-width) * 1px)); }
}
```

| 视口短边 | `1rem` | 正文 `0.9375rem` | 按钮 `2.75rem` |
| ---: | ---: | ---: | ---: |
| 320 ~ 393px | 16.0px | 15.0px | 44.0px |
| 430px | 17.5px | 16.4px | 48.1px |
| ≥ 472px | 19.2px | 18.0px | 52.8px |

## 2. Tailwind v4 映射

语义 Token 必须通过 `@theme inline` 映射给 Tailwind，编译结果才会引用运行时的 `var(--...)`，日 / 夜间切换才能生效：

```css
@theme inline {
  --color-surface: var(--color-surface);
  --color-ink: var(--color-ink);
  /* 其余颜色、字号、圆角同理，见 base.css */
}
```

| 字号 Token | 值 | 393px 下 | 行高 |
| --- | --- | --- | --- |
| `--text-2xs` | `0.6875rem` | 11px | `0.9375rem` |
| `--text-xs` | `0.75rem` | 12px | `1rem` |
| `--text-sm` | `0.875rem` | 14px | `1.25rem` |
| `--text-base` | `0.9375rem` | 15px | `1.375rem` |
| `--text-md` | `1rem` | 16px | `1.625rem` |
| `--text-lg` | `1.125rem` | 18px | `1.5625rem` |
| `--text-xl` | `1.375rem` | 22px | `1.8125rem` |

圆角：`--radius-xs 0.375rem` / `--radius-sm 0.625rem` / `--radius-md 0.875rem` / `--radius-lg 1.25rem` / `--radius-sheet 1.75rem` / `--radius-pill 9999px`。

## 3. 颜色（日间 / 夜间）

| Token | 日间 | 夜间 | 用途 |
| --- | --- | --- | --- |
| `--color-shell-outer` | `#E5E5EA` | `#0B0B0D` | 宽屏两侧衬底 |
| `--color-canvas` | `#F2F2F7` | `#000000` | 页面底色 |
| `--color-surface` | `#FFFFFF` | `#1C1C1E` | 卡片、正文、Sheet 主体 |
| `--color-surface-elevated` | `#FFFFFF` | `#2C2C2E` | 代码块、引用块 |
| `--color-surface-subtle` | `#EBEBF0` | `#242426` | 标签、骨架屏 |
| `--color-ink` | `#111113` | `#F5F5F7` | 标题、正文 |
| `--color-ink-secondary` | `#52525B` | `#A1A1AA` | 用户名、摘要 |
| `--color-ink-tertiary` | `#6E6E73` | `#8E8E93` | 时间、楼层号 |
| `--color-ink-read` | `#6B6B74` | `#8E8E96` | 已读标题 |
| `--color-accent` | `#007AFF` | `#0A84FF` | 链接、激活态 |
| `--color-accent-soft` | `rgba(0,122,255,.12)` | `rgba(10,132,255,.20)` | 强调浅底 |
| `--color-border` | `rgba(60,60,67,.12)` | `rgba(255,255,255,.12)` | 分割线 |
| `--color-border-strong` | `rgba(60,60,67,.22)` | `rgba(255,255,255,.20)` | 强调边框 |
| `--color-focus-ring` | `rgba(0,122,255,.45)` | `rgba(10,132,255,.55)` | 焦点环 |
| `--color-scrim` | `rgba(0,0,0,.28)` | `rgba(0,0,0,.56)` | 遮罩 |
| `--color-danger` | `#FF3B30` | `#FF453A` | 错误、清空 |
| `--color-success` | `#34C759` | `#30D158` | 成功 |

## 4. Liquid Glass（仅悬浮控制层）

| Token | 日间 | 夜间 |
| --- | --- | --- |
| `--glass-bg` | `rgba(255,255,255,.72)` | `rgba(38,38,42,.72)` |
| `--glass-bg-active` | `rgba(255,255,255,.88)` | `rgba(255,255,255,.14)` |
| `--glass-fallback-bg` | `#F9F9FB` | `#242428` |
| `--glass-border` | `rgba(255,255,255,.65)` | `rgba(255,255,255,.16)` |
| `--glass-specular` | `inset 0 1px 0.5px rgba(255,255,255,.85)` | `inset 0 1px 0.5px rgba(255,255,255,.22)` |
| `--glass-shadow` | `0 8px 28px rgba(15,23,42,.10), 0 1px 3px rgba(15,23,42,.06)` | `0 10px 30px rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.30)` |
| `--glass-blur` | `blur(22px) saturate(185%)` | 同左 |

## 5. 字体与尺寸

- `--font-sans`: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif`
- `--font-display`: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif`
- `--font-mono`: `"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- `--leading-tight: 1.35`（标题）/ `--leading-body: 1.65`（正文）
- `--tap-min: 2.75rem`（44px 热区）/ `--header-btn-size: 2.75rem` / `--tabbar-height: 3.625rem`
- `--shell-gutter: 1rem` / `--chrome-offset: 0.75rem` / `--control-gap: 0.5rem` / `--icon-size: 1.125rem`

## 6. 动效与层级

- `--ease-ios-nav: cubic-bezier(0.32, 0.72, 0, 1)`（页面、Sheet）
- `--ease-ios-spring: cubic-bezier(0.22, 1, 0.36, 1)`（胶囊切换、按压回弹）
- `--ease-out-fast: cubic-bezier(0.2, 0, 0, 1)`（轻量过渡）
- `--dur-nav: 340ms` / `--dur-sheet: 320ms` / `--dur-fast: 180ms`

| Z-Index Token | 值 | 用途 |
| --- | --- | --- |
| `--z-base` | 1 | 页面内容 |
| `--z-stack-under` | 10 | 底层页 |
| `--z-stack-active` | 20 | 活动页 |
| `--z-floating-chrome` | 40 | 顶栏、Tabbar |
| `--z-sheet-backdrop` | 60 | 遮罩 |
| `--z-sheet` | 70 | Sheet |
| `--z-lightbox` | 80 | 图片灯箱 |
| `--z-toast` | 90 | 轻提示、更新条 |
