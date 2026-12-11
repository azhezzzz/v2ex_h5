# 架构设计（Architecture）

> 本文只描述「系统怎么运作」。必须遵守的规则见 [CONVENTIONS.md](./CONVENTIONS.md)，具体数值见 [DESIGN_TOKENS.md](./DESIGN_TOKENS.md)。

## 1. 总览

```text
┌──────────────────────── 浏览器 / iOS PWA ────────────────────────┐
│  Vue 3.5 + TS + Vite 8 + Tailwind v4 + Konsta v5 + Vue Router 5  │
│  页面：KeepAlive + 独立滚动容器      壳层：顶栏 / Tabbar / 浮层   │
│  数据：TanStack Query（匿名快照持久化）+ IndexedDB 个人库          │
│  SW：仅 App Shell 预缓存 + 限量 V2EX 图片                         │
└───────────────┬──────────────────────────────────────────────────┘
                │ 同源 /api/v2ex/*      /app-config.json（no-cache）
┌───────────────▼──────────────────────────────────────────────────┐
│  Cloudflare Workers + Static Assets                              │
│  静态资源直出；仅 /api/* 进入 worker/index.ts                     │
│  GET 白名单 + 参数白名单 + Cache API（仅匿名 200）                │
└───────────────┬──────────────────────────────────────────────────┘
                ▼
        https://www.v2ex.com/api/*
```

## 2. 目录结构

```text
v2ex_h5/
├── .github/workflows/release.yml   # v* tag → 校验 → 推送 release 分支 → CF 部署
├── docs/                           # 三份规范文档
├── worker/index.ts                 # 同源边缘反代（/api/v2ex/*）
├── public/                         # _headers、favicon、PWA 图标
├── src/
│   ├── pages/                      # 文件路由（扁平点语法）
│   │   ├── index.vue               # /          首页（Tab）
│   │   ├── nodes.vue               # /nodes     节点（Tab）
│   │   ├── library.vue             # /library   个人库 / 设置（Tab）
│   │   ├── t.[id].vue              # /t/:id     帖子详情
│   │   └── go.[name].vue           # /go/:name  节点帖子流
│   ├── router/index.ts             # 路由实例与 RouteMeta 类型
│   ├── api/                        # 请求封装、类型、Query 定义（Phase 2 起）
│   ├── stores/                     # 全局状态（按需）
│   ├── composables/                # 项目特有 hooks（优先 @vueuse/core）
│   ├── components/                 # nav/ topic/ overlay/
│   ├── styles/                     # tokens.css / base.css / glass.css
│   ├── App.vue                     # 外壳：页面区 + 悬浮层
│   └── main.ts
├── index.html                      # PWA meta + 首帧主题/字号脚本
├── vite.config.ts                  # VueRouter()（早于 Vue()）+ Tailwind + PWA + app-config
├── wrangler.jsonc                  # Workers + Static Assets
└── .release-it.json                # 发版配置
```

## 3. 导航与页面

- **History 是唯一导航依据**：URL、前进 / 后退、深链、刷新恢复全部由 Vue Router 负责；页面缓存只是 History 的派生状态，不另维护一套栈。
- **页面缓存**：`<KeepAlive :max="6">` 缓存最近页面；每页一个独立滚动容器，离开时记录 `scrollTop`，返回时恢复。
- **页面元信息**：每页用 `definePage({ meta })` 声明 `title`、`tab`、`showTabbar`、`stack`。
- **返回**：顶栏提供返回按钮；无历史时回到所属 Tab。
- **右滑返回（后置，可选）**：Safari 浏览器态直接使用系统手势，不播自定义转场；仅在 PWA 独立模式（`display-mode: standalone`）下考虑自研跟手返回，届时再评估是否引入成熟库。
- **壳层**：顶栏、Tabbar、更新提示、Sheet、图片灯箱都挂在 `App.vue` 壳层，不放进页面容器。

## 4. 数据与存储

| 层 | 存什么 | 说明 |
| --- | --- | --- |
| `localStorage` | `theme`、`readingScale`、`apiBase` 等启动偏好 | 体积小，首帧同步读取 |
| IndexedDB 个人库 | 收藏、历史（500 条 LRU）、已读（2000 条 LRU）、节点总表 | 与 Query 快照分开存放、分开迁移 |
| IndexedDB Query 快照 | 匿名 v1 的热门 / 最新 / 常逛节点 / 近期帖子 | 白名单持久化；快照恢复完成后再发首轮请求；版本号只在结构不兼容时递增 |

### 刷新

- **请求交给 TanStack Query**：`staleTime` 默认 2 分钟，使用其内置的窗口聚焦、网络重连重新请求。
- **展示快照（薄适配层）**：列表页区分「当前展示」与「待应用新数据」。仅当页面活动、`scrollTop ≤ 16px`、无触摸与转场时直接替换；否则在顶部浮出「有新内容 · 点此刷新」。
- **状态文案**：区分 `离线 · 缓存于 X 分钟前` 与 `刷新失败 · 显示缓存`。
- **详情首屏**：从列表进入详情时，列表字段只作为 `placeholderData`，不写入详情缓存。

### 列表与分页边界

- v1 热门 / 最新 / 节点流不能翻页，到底部如实提示「当前接口仅提供近期帖子」。
- 将来接入真分页时：`IntersectionObserver` 的 `root` 必须是当前页的滚动容器；加并发锁、失败可重试、遇到空页或重复页即停止；不为拼 `@某人` 对话链自动拉取全部分页。

## 5. Cloudflare Worker 反代

- **部署**：`wrangler.jsonc` 中 `main: ./worker/index.ts`，`assets.run_worker_first: ["/api/*"]`，`not_found_handling: single-page-application`。
- **白名单**：仅 `GET`；上游固定 `https://www.v2ex.com/api`；路径与参数（`id`、`node_name`、`topic_id`、`name`、`username`、`p`）白名单校验。
- **缓存**：匿名请求用 `caches.default` 缓存 `200` 响应；`429` / `5xx` 透传不缓存。

| 路径 | TTL |
| --- | --- |
| `/topics/hot.json` | 60s |
| `/topics/latest.json` | 45s |
| `/topics/show.json` | 45s |
| `/replies/show.json` | 30s |
| `/nodes/show.json` | 3600s |
| `/nodes/all.json` | 86400s |
| `/members/show.json` | 600s |

- **v2 路由**：Worker 中已有的 v2 路由与 Token 隔离逻辑保留（带 Token 跳过缓存、`private, no-store`）。前端在 Phase 4 之前不接入 v2。

### 自定义 `apiBase`

设置页可把 API 前缀改为用户自建的 CORS 反代（默认 `/api/v2ex`），提供连通性测试与恢复默认；切换时清空 Query 缓存。本站 Worker 不接受任意目标域名。

## 6. PWA 与版本更新

- **SW（`vite-plugin-pwa`，`registerType: 'prompt'`）**：只预缓存 App Shell（HTML / JS / CSS / 图标），并以 `CacheFirst` 缓存 `*.v2ex.com` / `*.v2ex.co` 图片（150 张、7 天）；`/api/*` 与 `/app-config.json` 一律不经 SW。
- **版本检测**：构建时在 `index.html` 写入 `<meta name="app-version">`，并产出 `/app-config.json`（`no-cache`）。打开页面、切回前台、网络恢复、手动检查时拉取它，与运行中的 `__APP_VERSION__` 比对；不一致则提示新版本并调用 `registration.update()`，新 SW 就绪后由用户点击切换。
- **`app-config.json` 只放随版本发布的公开配置**：`version`、默认 `apiBase`，将来可加 `minVersion`（强制更新）、公告、功能开关。不放用户偏好、Token 等任何敏感信息。
- **`public/_headers`**：`/sw.js`、`/manifest.webmanifest`、`/app-config.json` 为 `no-cache`；`/assets/*` 为 `immutable`。

## 7. 发布流程

1. 本地 `npm run release`：`release-it` 先跑 typecheck + build，再改版本号、提交、打 `vX.Y.Z` tag 并推送。
2. GitHub Actions（`release.yml`）收到 `v*` tag：`npm ci` → typecheck → build → 推送到 `release` 分支 → 创建 GitHub Release。
3. Cloudflare 原生 Git 集成监听 `release` 分支，自动构建并部署（`NODE_VERSION=22`）。全程无需在 GitHub 中存放 CF Token。

## 8. 阶段计划

- [x] **Phase 0a 最小可部署底座**：文件路由 + 三个 Tab 与两个详情占位页、Token / 主题 / 阅读字号、玻璃 Tabbar、Worker 反代、PWA 提示更新 + `app-config.json` 版本检测、自定义 `apiBase`、release-it + Actions。
- [ ] **Phase 0b 底座完善**：
  - [ ] `app-config.json` 删除 `defaultCdnBase`
  - [ ] 开发环境用 `@cloudflare/vite-plugin` 运行真实 Worker，替代 Vite 简单代理
  - [ ] `release.yml` 增加 `npx wrangler deploy --dry-run`
- [ ] **Phase 1 阅读 MVP**：TanStack Query + 匿名快照持久化、DOMPurify；首页热门 / 最新 → 详情 → 回复；KeepAlive + 滚动恢复 + 返回按钮；展示快照刷新。
- [ ] **Phase 2 节点与个人库**：节点广场与搜索、固定节点、收藏 / 历史 / 已读。
- [ ] **Phase 3 体验增强（按真机体感决定）**：下拉刷新、图片灯箱、`@某人` 对话 Sheet、长回复虚拟列表、横滑切 Tab、PWA 独立模式跟手返回。
- [ ] **Phase 4 可选**：v2 Token（节点翻页、通知）。
