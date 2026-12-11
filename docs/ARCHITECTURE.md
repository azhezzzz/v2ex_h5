# 架构设计与部署方案（Architecture）

## 1. 整体架构概览

```text
┌──────────────────────────────────────────────────────────┐
│                    V2EX Glass H5 / PWA                   │
│  Vue 3.5 + TS + Vite 8 + Tailwind v4 + Konsta UI v5      │
├──────────────────┬──────────────────┬────────────────────┤
│  Router + Stack  │  Data & Storage  │  Shell Overlays    │
│ - Vue Router 5   │ - TanStack Query │ - Konsta Glass Nav │
│   (File Routes)  │   + Official     │ - Glass Tabbar     │
│ - PageStack      │     Persister    │ - Reka UI Drawer   │
│   (KeepAlive/转场)│ - VueUse / IDB   │ - PhotoSwipe       │
│                  │   (收藏/历史/已读)│ - PWA Update Toast │
└────────┬─────────┴────────┬─────────┴────────────────────┘
         │                  │  /api/v2ex/* (Same-Origin)
         │                  ▼
┌────────┴─────────────────────────────────────────────────┐
│              Proxy Layer (Same-Origin)                   │
│  Dev: Vite server.proxy  |  Prod: Cloudflare Worker      │
│  - Workers + Static Assets (run_worker_first: ["/api/*"])│
│  - GET-only + Fixed Upstream + Path & Query Whitelist    │
│  - Cache API verified hit + 200-only + 429 backoff       │
│  - X-V2EX-Token -> Bearer (private, no-store, no logs)   │
└──────────────────────────┬───────────────────────────────┘
                           ▼
               https://www.v2ex.com/api/*
```

---

## 2. 目录结构

```text
v2ex_h5/
├── .github/
│   └── workflows/
│       └── release.yml            # 监听 v* tag -> 构建校验 -> 同步 release 分支触发 CF + GitHub Release
├── docs/                          # 强制开发约束、Token 与架构文档
│   ├── ARCHITECTURE.md
│   ├── CONVENTIONS.md
│   └── DESIGN_TOKENS.md
├── worker/                        # Cloudflare Worker（与 Static Assets 一体部署）
│   └── index.ts                   # 生产期同源边缘反代（拦截 /api/v2ex/*）
├── public/
│   ├── _headers                   # 静态资源与 SW 缓存头（Worker Static Assets 原生支持）
│   └── icons/                     # PWA 图标（192 / 512 / maskable / apple-touch-icon）
├── src/
│   ├── styles/                    # tokens.css / base.css / glass.css / prose.css
│   ├── pages/                     # Vue Router 5 扁平文件路由页面（无目录嵌套布局）
│   │   ├── index.vue              # /          首页信息流（根 Tab）
│   │   ├── nodes.vue              # /nodes     节点广场（根 Tab）
│   │   ├── library.vue            # /library   收藏 / 历史 / 设置（根 Tab）
│   │   ├── t.[id].vue             # /t/:id     帖子详情（推入 PageStack）
│   │   └── go.[name].vue          # /go/:name  节点帖子流（推入 PageStack）
│   ├── router/                    # index.ts（接入 auto-routes、RouteMeta 类型与守卫）
│   ├── api/                       # client.ts / v2ex.ts / types.ts / queries.ts
│   ├── stores/                    # navStack.ts / userLocal.ts / overlay.ts
│   ├── composables/               # 基于 @vueuse/core 扩展的项目特有 hooks & 手势
│   ├── components/                # glass/ (Konsta 封装) nav/ topic/ overlay/ (Reka Drawer)
│   ├── App.vue                    # 外壳：PageStack + 外层悬浮玻璃 Chrome + 全局浮层
│   └── main.ts
├── typed-router.d.ts              # vue-router/vite 自动生成的强类型路由声明
├── index.html                     # PWA Meta + 防闪烁初始化脚本
├── .release-it.json               # release-it 发版配置（改版本号 + commit + v* tag + push）
├── vite.config.ts                 # VueRouter()（必须早于 Vue()）+ Tailwind v4 + PWA + Dev Proxy
└── wrangler.jsonc                 # Cloudflare Workers + Static Assets (v2ex-h5) 部署配置
```

---

## 3. 导航、页面栈与缓存架构

### 3.1 Vue Router 5 与 PageStack 分工
- **Vue Router 5（内置 `vue-router/vite` 文件路由）**：负责真实 URL（`src/pages/` 扁平点语法映射 `/`、`/t/:id`、`/go/:name`、`/nodes`、`/library`）、强类型 `typed-router.d.ts`、浏览器 History、分享链接直达与刷新恢复；每页通过 `definePage({ meta: { ... } })` 声明根 Tab / Tabbar 显隐 / 栈属性（注意 `vite.config.ts` 中 `VueRouter()` 插件必须位于 `Vue()` 之前）。
- **自研轻量 PageStack（`navStack.ts`，保持极薄）**：
  - 维护活动栈帧列表（上限淘汰策略，如保留最近 `8` 层防止长浏览内存膨胀），每层独立 `overflow-y: auto` 容器与精确 `scrollTop` 恢复。
  - 承载跟手右滑返回转场（顶层平移 + 底层 `-30%` 视差 + 压暗幕），完成后触发 `router.back()` 保持 URL 与栈状态严格一致。
  - 浏览器系统返回 / 物理返回键统一遵循浮层关闭优先级：`PhotoSwipe > MentionDrawer (Reka UI) > PageStack > Tab`。

### 3.2 壳层布局隔离（规避 Safari `transform` + `fixed` 坑）
- 任何需要施加 `transform` 的页面栈容器内部**禁止放置 `position: fixed` 悬浮控件**。
- 底部悬浮胶囊 Tabbar、顶部悬浮玻璃导航按钮（优先复用 **Konsta UI v5** 组件）、Sheet（`reka-ui` `Drawer`）、PhotoSwipe 均位于 App 根壳层，统一约束 `max-width: var(--vw-max); margin: 0 auto;`（Phase 0 需首要验证 Konsta 固定栏在 `672px` 居中壳层下的宽度与定位表现）。

### 3.3 本地存储、离线恢复与刷新策略

#### 三层存储职责（互不重叠）
1. **启动级同步偏好（`localStorage`）**：`theme`、`readingScale`、`pinnedNodes`、`lastActiveTab`、自定义源配置（`apiBase`、`cdnBase`、`imageProxyTemplate`）、独立存放的 `v2Token`。体积极小，保证首帧同步读取无闪烁。
2. **个人业务数据（`IndexedDB` 独立存储）**：
   - 收藏夹（区分“收藏记录元数据”与“完整正文是否已离线缓存”）；
   - 浏览历史（含必要展示字段与上次阅读位置，上限 `500` 条 LRU）；
   - 已读映射（`readAt + lastReplyCount`，上限 `2000` 条 LRU，用于标题降权与检测新回复）；
   - 节点总表索引（`/nodes/all.json` 缓存，供离线节点搜索，不重复进入第 3 层）。
3. **匿名 API 快照（`IndexedDB` + `@tanstack/query-persist-client-core` + `@tanstack/query-async-storage-persister`）**：
   - 采用**匿名 v1 Query 白名单**，仅持久化热门、最新、常逛节点与近期帖子快照，同时校验请求确实未携带 Token；
   - 无需等待网络，IndexedDB 异步恢复完成后立即渲染缓存，且**先完成快照恢复再发起首轮网络校验**，避免恢复与请求竞争；
   - 满足 `gcTime >= maxAge`，为快照设置条目/体积上限；版本号仅在数据结构不兼容时递增（绝不绑定每次 build hash），升级仅清理 Query 快照，个人数据走独立迁移。

#### 不打扰的刷新策略（展示快照与请求解耦）
- **展示快照解耦**：信息流页面维护“当前展示快照”与“待应用新版本”，避免 TanStack Query 后台回源后直接顶飞用户正在阅读的列表。
- **静默替换条件**：仅当同时满足 **页面处于活动态 + `scrollTop <= 16px` + 无触摸/无惯性滚动/非返回转场/非滚动恢复中** 时，自动替换展示列表；否则保留当前视图并在顶部浮出轻量 Liquid Glass 胶囊（`有新内容 · 点此刷新`）。
- **单一刷新调度入口**：页面挂载、Tab 激活、详情返回（**先恢复滚动位置，再判断刷新**）、`visibilitychange`、网络重连统一收口到一个调度器，仅检查活动页并合并在途请求（默认 `staleTime = 2 分钟`），后台 Tab 各自保存滚动位置与待更新状态。
- **状态文案区分**：明确区分 `离线 · 缓存于 X 分钟前` 与 `刷新失败 · 显示缓存`；缓存时间仅记录上次成功时间，失败不重置。

#### 阻尼下拉刷新（PTR）与手势边界
- 仅允许**手指落下时已在顶部（含 Safari 负 `scrollTop` 兼容）且滚动已稳定**的单指下拉进入候选；同一次手势先向上滚动再滑到顶，不得中途接管 PTR。
- 达到方向阈值后单次手势锁定归属；高优先级手势（图片/抽屉/边缘返回/横向 Tab/多指缩放）优先；刷新期间保留旧列表并合并并发请求。
- 独立滚动容器默认 `overscroll-behavior-y: contain`（若真机实测双重回弹再评估 `none`）；严禁全局 `touch-action: none`，Touch Events 仅在确认接管且 `cancelable` 时阻止默认滚动；**必须保留顶栏显式点击刷新入口兜底**。

#### 列表预填、自动加载与回复接口契约
- **详情首屏预填**：从列表进入帖子详情时，仅通过 `placeholderData` 立即渲染已有字段，绝不把摘要当完整详情写入正式缓存。
- **有限列表收敛**：v1 热门 / 最新 / 节点流不支持翻页，到底部展示如实文案（`当前接口仅提供近期帖子 · 下拉刷新`），v1 节点页可轻提示配置 v2 Token 解锁翻页。
- **真分页自动加载**（v2 节点流、v2 分页回复）：
  - 使用 `IntersectionObserver`（`rootMargin: '300px 0px'`），**`root` 必须指向当前页面的独立滚动容器**，且仅在活动页面观察；
  - 并发锁防重、单页失败展示“轻点重试”、连续空页/重复整页停止防循环，刷新第一页时重置旧分页链；不硬编码假设 v2 回复固定为 20 条/页。
- **帖子回复默认路径（实测先行）**：
  - 公开帖优先尝试匿名 v1（进入 Phase 3 前先拿长帖实测 v1 返回完整性、分页参数与解析耗时，不预先把“一次拿全”当绝对保证）；
  - 若 v1 失败或不完整且用户配置了 Token，整帖切换至 v2 分页；需鉴权才可见的内容始终走 v2 且禁止落入匿名持久化。
- **`@某人` 对话抽屉与 Virtua 验证**：
  - `#楼层` 建立确定引用关联，`@用户名` 标注为基于上下文推测的对话关系；v2 分页遇到未加载楼层显示“尚未加载 · 按需补取”，绝不自动拉完全部页；
  - Virtua 接入前先真机验证图片懒加载撑高、切换 `--reading-scale` 字号、页面返回后的滚动锚点稳定性。

---

## 4. Cloudflare Workers + Static Assets 边缘代理策略

采用 Cloudflare 新一代 **Workers + Static Assets** 一体部署：
- `wrangler.jsonc` 配置 `main: "./worker/index.ts"`，以及 `assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "single-page-application", run_worker_first: ["/api/*"] }`。
- 静态文件（HTML / JS / CSS / Icons）直接由边缘静态层返回（不消耗 Worker 调用次数），SPA 深链自动回落 `index.html`；仅 `/api/*` 优先进入 `worker/index.ts` 执行同源反代与配额保护。

### 4.1 严格安全校验
- 仅放行 `GET`（以及必要预检 `OPTIONS`），固定上游域名 `https://www.v2ex.com/api`。
- 严格校验路径白名单与允许的查询参数（如 `id`、`node_name`、`topic_id`、`name`、`username`、`p`），丢弃未知参数防止缓存击穿与开放代理滥用。
- 仅缓存 `200 OK` 响应；若上游返回 `429` 或 `5xx`，透传明确错误码并在前端做退避提示，绝不写入缓存。

### 4.2 边缘缓存实测与三层 Token 隔离

| 路径 | 协议 | 匿名缓存策略 | 说明 |
| --- | --- | --- | --- |
| `/topics/hot.json` | v1 | TTL `60s`（边缘 Cache API + `waitUntil` 刷新） | 热门列表 |
| `/topics/latest.json` | v1 | TTL `45s` | 最新列表 |
| `/topics/show.json` | v1 | TTL `45s`（Cache Key 含白名单查询参数） | 帖子详情 / 节点帖子 |
| `/replies/show.json` | v1 | TTL `30s`（Cache Key 含 `topic_id`） | 帖子回复 |
| `/nodes/show.json` | v1 | TTL `3600s` | 节点详情 |
| `/nodes/all.json` | v1 | TTL `86400s` | 全部节点索引 |
| `/members/show.json` | v1 | TTL `600s` | 用户基础信息 |
| `/v2/*` | v2 | **完全禁用共享缓存**（`private, no-store`） | 必须带 `X-V2EX-Token` 转为 `Bearer` 转发 |

> **关键实现约束**：
> 1. 匿名缓存**必须通过 Cloudflare Cache API（`caches.default.match/put`）显式控制并实测命中率**，不可仅依赖 `cf.cacheEverything` 盲目假设生效；若需 SWR，显式使用 `context.waitUntil()` 后台回源更新。
> 2. **三层 Token 隔离**：
>    - **边缘代理层**：带 Token 请求跳过 `caches.default`，返回 `Cache-Control: private, no-store`，日志严禁记录 Token。
>    - **Service Worker 层**：所有 `/api/*` 请求一律直通网络（不做 SW API 缓存）。
>    - **客户端 Query 层**：鉴权 Query Key 仅使用**会话隔离标识**（严禁放入原始 Token），永不写入 IndexedDB 持久化；修改或移除 Token 时立即清空对应 Query 缓存。

### 4.3 设置页自定义 API Base / CDN Base / 图片代理
- **`apiBase`**（默认 `/api/v2ex`，走本站同源 Worker 反代）：支持用户填入自己的 CORS 反向代理前缀（如自建 CF Worker / Nginx）；前端直接请求该地址，**本站 `/api/v2ex/*` 绝不接受任意目标域名、绝不做开放代理**。
- **`cdnBase`**（默认 `https://cdn.v2ex.com`）：仅重写 `cdn.v2ex.com` 域名的头像与 V2EX 官方图片前缀。
- **`imageProxyTemplate`**（默认空，直连 + `no-referrer`）：可选高级项，支持类似 `https://my-img.example.com/?url={url}` 的模板，用于解决第三方外链图床加载慢或防盗链。
- **交互与安全约束**：
  - 设置页提供“连通性测试”和“一键恢复默认”；
  - 切换 `apiBase` 时立即清空/刷新当前 Query 缓存，避免混入旧数据源；
  - 若同时配置了自定义 `apiBase` 与 `v2Token`，界面必须显式提示 Token 将发送至该自定义代理，仅限可信自建代理使用。

---

## 5. PWA + Service Worker 策略

使用 `vite-plugin-pwa`（底层 Workbox `generateSW`），**SW 专注负责应用外壳（App Shell）与限量图片缓存，彻底不做 API 缓存**，离线 JSON 数据统一由 TanStack Query + IndexedDB 持久化承担，避免双层缓存冲突：

- **安装形态**：`display: standalone`、竖屏优先、完整 `apple-touch-icon` 与 `maskable` 图标。
- **更新策略**：`registerType: 'prompt'`。检测到新版本后仅在底部展示轻量 Liquid Glass 提示条，由用户主动点击刷新，绝不在阅读中途强制重载。
- **路由分层（极简清晰）**：
  1. **App Shell（HTML / JS / CSS / Icons）** → **Precache**，离线秒开应用外壳；`navigateFallbackDenylist` 排除 `/^\/api\//`。
  2. **所有 `/api/*` 请求** → **直通网络（不经 SW 缓存）**，历史版本若存在旧 API Cache，激活时显式清理。
  3. **V2EX 域名图片（`*.v2ex.com` / `*.v2ex.co`）** → **`CacheFirst`**（上限 150 张、7 天过期，不无限制缓存第三方任意域名图床）。
- **Cloudflare `public/_headers`**：强制 `/sw.js` 与 `/manifest.webmanifest` 为 `no-cache`，哈希后的 `/assets/*` 为 `public, max-age=31536000, immutable`。

---

## 6. 发布与 CI/CD 流水线（`release-it` + GitHub Actions → CF Workers）

- **部署形态**：Cloudflare **Workers + Static Assets**（原生 Git 集成，项目名 **`v2ex-h5`**，`npm run build` + `npx wrangler deploy` 一体部署 `dist/` 与 `worker/index.ts`；在 CF 项目构建环境变量中配置 `NODE_VERSION=22`，关闭预览构建）。
- **零 CF Token + 严格 Tag 触发**：
  - 将 Cloudflare 项目的生产分支指向 **`release`**（前期首通可先在 `main` 验通首包，随后切至 `release`）；平时 push `main` **不触发**线上部署；
  - 本地执行 `npm run release`（`release-it` 完成 `npm.publish: false` 升级版本号 → 生成 release commit → 打 `vX.Y.Z` tag → `git push --follow-tags`）；
  - GitHub 收到 `v*` tag 后触发 `.github/workflows/release.yml`：
    1. `npm ci` → `npm run typecheck` → `npm run build` 校验通过；
    2. 使用 GitHub 内置 `GITHUB_TOKEN` 将该 tag 对应提交同步推送到 `release` 分支 → **Cloudflare 自动拉取构建并部署上线**（全程零 Cloudflare API Token 暴露在 GitHub Secrets 中，权限天然隔离在单仓库）；
    3. 自动创建对应版本的 GitHub Release。

---

## 7. 分阶段推进计划

- **Phase 0（基座搭建）**：Vue 3.5 / Vite 8 / Tailwind v4 / Vue Router 5（内置文件路由）/ `@vueuse/core` / Konsta UI v5 / TanStack Query + 官方 Persister / PWA 脚手架 + `tokens.css`（`--rem-base: 16`）/ `base.css` / `glass.css` + 日夜间主题与阅读字号切换 + Konsta 固定栏 `672px` 居中约束验证 + `worker/index.ts` 边缘反代与 `wrangler.jsonc` + `release-it` 与 `.github/workflows/release.yml` + 底座验收页。
- **Phase 1（导航与玻璃壳层）**：Vue Router 5 + PageStack Keep-Alive 缓存与淘汰 + 跟手右滑返回 + 基于 Konsta UI v5 的外层悬浮胶囊 Tabbar 与顶部玻璃按钮。
- **Phase 2（信息流与节点）**：首页热门/最新/自定义节点列表 + 展示快照解耦与刷新调度器 + 阻尼下拉刷新 + 节点搜索与固定（按需引入 Embla）。
- **Phase 3（详情与长回复）**：列表 `placeholderData` 首屏秒开 + Virtua 长回复真机锚点验证 + OP 高亮 + 基于 `reka-ui` `Drawer` 的 `@某人` 实色主体/局部玻璃顶栏对话抽屉。
- **Phase 4（媒体、本地库与真机打磨）**：PhotoSwipe 大图灯箱 + IndexedDB 收藏/历史/已读管理 + 设置页（v2 Token 隔离清理 + 自定义 `apiBase` / `cdnBase` / `imageProxyTemplate` 与连通性测试）+ iOS Safari / PWA 真机 60/120fps 验收。
