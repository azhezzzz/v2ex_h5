# 架构设计（Architecture）

> 本文只描述「系统怎么运作」。必须遵守的规则见 [CONVENTIONS.md](./CONVENTIONS.md)，具体数值见 [DESIGN_TOKENS.md](./DESIGN_TOKENS.md)。

## 1. 总览

```text
┌──────────────────────── 浏览器 / iOS PWA ────────────────────────┐
│  Vue 3.5 + TS + Vite 8 + Tailwind v4 + Konsta v5 + Vue Router 5  │
│  页面：KeepAlive + 独立滚动容器      壳层：顶栏 / Tabbar / 浮层   │
│  数据：TanStack Query（匿名快照持久化）+ IndexedDB 个人库          │
│  SW：仅 App Shell 预缓存 + 限量 V2EX 图片                         │
└───────────────┬───────────────────────────────┬──────────────────┘
                │ 静态资源 + /app-config.json    │ ${apiBase}/api/*
┌───────────────▼────────────────┐   ┌──────────▼──────────────────┐
│  Cloudflare Static Assets      │   │  默认 https://www.v2ex.com  │
│  纯静态托管 dist/ + SPA 回退    │   │  或用户配置的 CORS 反代前缀 │
└────────────────────────────────┘   └─────────────────────────────┘
```

## 2. 目录结构

```text
v2ex_h5/
├── .github/workflows/release.yml   # v* tag → 校验 → 推送 release 分支 → CF 部署
├── docs/                           # 三份规范文档
├── public/                         # _headers、favicon、PWA 图标
├── src/
│   ├── pages/                      # 文件路由（扁平点语法）
│   │   ├── index.vue               # /          首页（Tab）
│   │   ├── nodes.vue               # /nodes     节点（Tab）
│   │   ├── library.vue             # /library   个人库 / 设置（Tab）
│   │   ├── t.[id].vue              # /t/:id     帖子详情
│   │   └── go.[name].vue           # /go/:name  节点帖子流
│   ├── router/index.ts             # 路由实例与 RouteMeta 类型
│   ├── api/                        # 请求封装、类型、Query 定义（Phase 1 起）
│   ├── stores/                     # 全局状态（按需）
│   ├── composables/                # 项目特有 hooks（优先 @vueuse/core）
│   ├── components/                 # nav/ topic/ overlay/
│   ├── styles/                     # tokens.css / base.css / glass.css
│   ├── App.vue                     # 外壳：页面区 + 悬浮层
│   └── main.ts
├── index.html                      # PWA meta + 首帧主题/字号脚本
├── vite.config.ts                  # VueRouter()（早于 Vue()）+ Tailwind + PWA + app-config
├── wrangler.jsonc                  # Cloudflare Static Assets 纯静态部署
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
| IndexedDB 个人库 | 收藏、历史（500 条 LRU）、已读（2000 条 LRU） | 与 Query 快照分开存放、分开迁移 |
| IndexedDB Query 快照 | 匿名 v1 的热门 / 最新 / 全部节点目录 / 常逛节点 / 近期帖子 | 白名单持久化；快照恢复完成后再发首轮请求；版本号只在结构不兼容时递增 |

### 刷新

- **请求交给 TanStack Query**：`staleTime` 默认 2 分钟，使用其内置的窗口聚焦、网络重连重新请求。
- **展示快照（薄适配层）**：列表页区分「当前展示」与「待应用新数据」。仅当页面活动、`scrollTop ≤ 16px`、无触摸与转场时直接替换；否则在顶部浮出「有新内容 · 点此刷新」。
- **状态文案**：区分 `离线 · 缓存于 X 分钟前` 与 `刷新失败 · 显示缓存`。
- **详情首屏**：从列表进入详情时，列表字段只作为 `placeholderData`，不写入详情缓存。

### 节点广场

- 首页顶部将「全部 / 最热」提前，其后为技术、创意、好玩、Apple、酷工作、交易、城市、问与答、VXNA。分类与节点入口固定配置，不依赖全量节点目录请求。点击分类直接合并固定节点的匿名 v1 近期主题，按最近活跃时间排序并去重；任一节点失败时整组报错，保留已有完整快照。下方节点用于进一步筛选，再点分类或分类内「全部」恢复合并。复用 TanStack 节点缓存，显式刷新先将组成节点缓存标为过期。分类范围与排序不等同官网分类流；不解析网页，R2 无对应 API 因此不提供入口，VXNA 为官网外链。「全部」对应匿名 latest 近期主题，切源时回顶。
- `/nodes` 使用匿名 `nodes/all.json` 获取节点目录，复用 TanStack Query 与匿名快照持久化；切换代理时沿用统一清理逻辑。
- 提供「热门 / 全部」与本地搜索，按节点名称、标题与备用标题匹配；热门默认展示按收藏人数 `stars` 排序的前 30 个节点（不代表实时活跃度），搜索覆盖全量目录，「全部」与大量搜索结果按批展开以避免一次挂载过多 DOM。
- 点击节点进入现有 `/go/:name` 帖子流；节点目录筛选与帖子分页是独立能力，当前帖子流仍只显示近期主题。

### 列表与分页边界

- v1 热门 / 最新 / 节点流不能翻页，到底部如实提示「当前接口仅提供近期帖子」。
- 将来接入真分页时：`IntersectionObserver` 的 `root` 必须是当前页的滚动容器；加并发锁、失败可重试、遇到空页或重复页即停止；不为拼 `@某人` 对话链自动拉取全部分页。

## 5. 纯静态部署与 API 地址配置

- **部署形态**：纯静态 SPA + PWA，由 Cloudflare Workers Static Assets 直接托管 `dist/`（`wrangler.jsonc` 仅配置 `assets: { directory: "./dist", not_found_handling: "single-page-application" }`，不含后端 Worker 代码）。
- **站点前缀（`apiBase`）**：
  - 默认值为 `https://www.v2ex.com`（代码仓库不硬编码私人代理域名）。
  - JSON 接口统一按 `${apiBase}/api/<path>` 拼接（例如 `${apiBase}/api/topics/hot.json`）；用户输入末尾的 `/` 或 `/api` 时自动规范化去掉。
  - 因为 V2EX 官方接口未开放浏览器 CORS，浏览器直连默认地址会遇到跨域拦截；用户在设置页填入自己可用的 CORS 反代前缀（例如 `https://your-proxy.example.com/https://www.v2ex.com`）即可正常拉取数据。
  - 设置页提供连通性测试与恢复默认；切换地址时清空 Query 缓存；请求因 CORS / 网络失败时引导前往设置页配置代理。

## 6. PWA 与版本更新

- **SW（`vite-plugin-pwa`，`registerType: 'prompt'`）**：只预缓存 App Shell（HTML / JS / CSS / 图标），并以 `CacheFirst` 缓存 `*.v2ex.com` / `*.v2ex.co` 图片（150 张、7 天）；V2EX API 请求与 `/app-config.json` 一律不经 SW 缓存。
- **版本检测**：构建时在 `index.html` 写入 `<meta name="app-version">`，并产出 `/app-config.json`（`no-cache`）。打开页面、切回前台、网络恢复、手动检查时拉取它，与运行中的 `__APP_VERSION__` 比对；不一致则提示新版本并调用 `registration.update()`，新 SW 就绪后由用户点击切换。
- **`app-config.json` 只放随版本发布的公开配置**：`version`、`defaultApiBase`（`https://www.v2ex.com`），将来可加 `minVersion`（强制更新）、公告、功能开关。不放用户偏好、Token 等任何敏感信息。
- **`public/_headers`**：`/sw.js`、`/manifest.webmanifest`、`/app-config.json` 为 `no-cache`；`/assets/*` 为 `immutable`。

## 7. 发布流程

1. 本地 `npm run release`：`release-it` 先跑 typecheck + build，再改版本号、提交、打 `vX.Y.Z` tag 并推送。
2. GitHub Actions（`release.yml`）收到 `v*` tag：`npm ci` → typecheck → build → `npx wrangler deploy --dry-run` → 推送到 `release` 分支 → 创建 GitHub Release。
3. Cloudflare 原生 Git 集成监听 `release` 分支，自动构建并部署（`NODE_VERSION=22`）。全程无需在 GitHub 中存放 CF Token。

## 8. 阶段计划

- [x] **Phase 0a 最小可部署底座**：文件路由 + 三个 Tab 与两个详情占位页、Token / 主题 / 阅读字号、玻璃 Tabbar、PWA 提示更新 + `app-config.json` 版本检测、自定义 API 前缀、release-it + Actions。
- [x] **Phase 0b 转为纯静态架构**：
  - [x] 移除 `worker/index.ts`、`tsconfig.worker.json` 与 Vite 开发代理，`wrangler.jsonc` 改为纯静态 Assets 配置
  - [x] 默认站点前缀改为 `https://www.v2ex.com`（统一拼 `/api/...`，兼容末尾 `/` 与 `/api`），`app-config.json` 删除 `defaultCdnBase`
  - [x] `release.yml` 增加 `npx wrangler deploy --dry-run`
- [x] **Phase 1 阅读 MVP**：TanStack Query + 匿名快照持久化、DOMPurify；首页热门 / 最新 → 详情 → 回复；KeepAlive + 滚动恢复 + 返回按钮；展示快照刷新。
- [ ] **Phase 2 节点与个人库**：
  - [x] 节点广场：热门 / 全部、本地搜索、进入节点帖子流。
  - [ ] 固定节点、收藏 / 历史 / 已读。
- [ ] **Phase 3 体验增强（按真机体感决定）**：下拉刷新、图片灯箱、`@某人` 对话 Sheet、长回复虚拟列表、横滑切 Tab、PWA 独立模式跟手返回。
- [ ] **Phase 4 可选**：v2 Token（节点翻页、通知）。
