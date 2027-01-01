# Pitchline

Pitchline 是一个可以部署在 GitHub Pages 的中英文足球比分站。浏览器直接读取 SportScore 的公开 JSON。默认无密钥、无登录、无数据代理，线上只需托管静态文件。源码没有内置比分数据，也不会在请求失败时切换到演示列表。

## 快速开始

开发机推荐 Node.js 24 与 npm。Node.js 仅用于安装、测试、开发服务器和打包，访客浏览器和托管端无需安装任何运行时。在含 `package.json` 的项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端中 Vite 给出的本地网址。匿名访问无需复制配置文件。生产打包和预览是供部署者后续执行的独立命令，源码包中不附带产物。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | TypeScript 严格类型检查，不产生编译文件 |
| `npm test` | 运行离线单元测试。测试内的模拟响应只用于断言，不被页面引用 |
| `npm run dev -- --base /pitchline/` | 用开发服务器模拟项目子路径 |
| `npm run build` | 运行类型检查后用 Vite 生成静态目录 `dist/` |
| `npm run preview` | 在已经生成 `dist/` 后本地预览 |

请通过 HTTP 或 HTTPS 访问网页，直接双击 `index.html` 不会编译 TSX。静态部署后仍需联网才能取得最新数据。

## 使用方式

- **比分**默认按 UTC 今天查询。点击日期或左右箭头查看其他比赛日，点击“今天”返回。比赛时间均为 UTC，更新时间按浏览器本地时区显示。首页优先列出有直播的联赛。焦点位从回包中按热门联赛顺序选取最多五场有 ID 和双方队徽的比赛。
- **实时**单独读取正在进行的比赛。顶部导航的实时页可自动刷新。首页的“进行中”只过滤所选日期已有的比赛。两个页面都有手动刷新、更新时间和缓存标记。
- **筛选和搜索**可按联赛、国家或地区、状态和星标筛选。筛选框支持队名、联赛名或双队组合，如 `Leeds vs Everton`，忽略大小写和常见重音。顶部搜索或键盘 `/` 打开全站搜索，至少两个字符、提交后才调用远端。按 Esc 关闭。比赛组合搜索只查当前列表。
- **单场**通过比赛行进入。展示双方、比分、状态、开球时间及实际存在的半场、点球、轮次、场地、裁判、时间轴、统计、首发和替补。点击队名进入球队，点击联赛名进入联赛。详情右上方按钮可复制链接，剪贴板受限时显示可手动复制的地址。
- **联赛**可从当日赛事、常用联赛或全站搜索进入。按日期查询赛程与赛果，另有当前积分榜、射手榜和助攻榜。当日没有比赛时会尝试展示积分榜。首页侧栏默认显示英超，联赛选择器也控制下方射手榜。**球队**显示基本信息、近期赛果、未来赛程及可用球员名单。
- **收藏**可保存比赛、联赛、球队。列表旁的星标开关会匹配直接收藏的比赛或所属联赛、任一参赛队。收藏页保留链接，不会批量查询收藏对象。点击一条收藏再读取其最新数据。
- 首次使用按浏览器语言选择中文或英文。导航栏可切换语言和浅色／深色主题。`localStorage` 存储收藏、语言、主题和本机限额信息。清除站点数据会重置偏好。存储被禁用时仍可使用本页内存，刷新后可能丢失偏好。
- 每个视图底部都保留可点击的 [Powered by SportScore](https://sportscore.com/) 原文链接，搜索对话框也有同样的链接。请勿隐藏、重定向或移除。组件见 `src/components/Header.tsx` 和 `src/main.tsx`。

## SportScore 调研与接口清单

依据 [足球开发文档](https://sportscore.com/developers/football-api/)、[REST 与 Widget 说明](https://sportscore.com/developers/)、[OpenAPI 3.0 原文件](https://sportscore.com/developers/openapi.yaml)、[API 条款](https://sportscore.com/developers/terms/) 和实际响应核对。以下梳理以 2027 年 1 月 1 日核对的公开契约为准。免费服务没有可用性保证，禁止规避限流、批量转售数据或镜像为竞争性数据源。网站只消费数据。

所有接口均为 HTTPS GET，域名默认 `https://sportscore.com`，响应为 JSON。下表参数列中的 `sport` 均为 `football`。所有 `/api/widget/` 请求另带 `src=Pitchline`。OpenAPI 将部分 v1 资源列为 Widget 别名。对于这些资源本项目直接使用文档列出的 Widget 路径，便于按官方办法标明来源。

| 已实现功能 | 地址与所用参数 | 实际读取的主要字段 |
| --- | --- | --- |
| 首页、日期、联赛目录、联赛某日赛程和赛果 | `/api/v1/fixtures/`，`sport, date, limit=200`。联赛页再带 `competition=<slug>` | `sport, date, count, matches[]` |
| 实时列表 | `/api/v1/football/live/`，无查询参数 | `count, matches[]`，含 `live_minute` 和比分 |
| 单场详情 | `/api/widget/match/`，`sport, id` | `match` 及其 `incidents[], stats[], lineups`、半场比分、轮次、裁判、场地等 |
| 球队 | `/api/widget/team/`，`sport, slug, limit=20` | `team.{name,slug,logo,country}, squad[], matches[]` |
| 当前积分榜 | `/api/widget/standings/`，`sport, slug` | `competition, competition_logo, tables[].group, tables[].rows[]`。包括 `pos, team, team_slug, team_logo, p, w, d, l, gd, pts, form` |
| 射手榜、助攻榜 | `/api/widget/topscorers/`，`sport, slug, stat=goals` 或 `assists`，`limit=10` | `scorers[]` 的排名、球员、俱乐部、图片、进球和助攻 |
| 远程搜索 | `/api/v1/search/`，`sport, q, limit=12` | `teams[], competitions[]` 中的 `name, logo, slug`。接口还返回 `players[]`，本站未做球员详情 |

### 结构、筛选和分页

- 赛程对象常见字段包括 `home, away, home_logo, away_logo, home_slug, away_slug, competition, competition_slug, competition_logo, country, time, status, live_minute, home_score, away_score, url`。没有独立 `id` 时，按 OpenAPI 的 MatchId 说明读取比赛 URL 最末段。详情也接受 `slug`，但同一对球队可能有多次交手，本项目只用精确 ID。缺少两者时仍显示比赛，不提供可能跳错的链接。
- 官方结构和实际响应可能出现数字、数字字符串及 `null`。解析层保留零分，缺项用短横线。总进球含加时，不含点球大战，`home_shootout_score / away_shootout_score` 另列。事件尽量使用 `time, type, side, player, player_in, player_out`，统计读取 `label, home, away, suffix`，阵容读取双方的 `*_formation, *_xi, *_subs`。缺少数据便省略相关模块。图片地址无效或加载失败则换成盾牌图标。
- `fixtures` 的 `date` 为 UTC 日 `YYYY-MM-DD`，默认今天。支持 `competition`、`team` 的 slug 和 `status`，可选值有 `live, finished, upcoming, postponed, interrupted, abandoned, cancelled`。响应还可能含 `unknown`。后三类异常和延期等在“其他”中逐场标识，未知结果不视为完赛。国家、关键词和收藏在本地筛选，未添加文档没有的远程参数。
- 单日 `limit` 默认 100，上限 200。未找到官方 `page`、`offset` 或游标参数。站点在一份响应中每次展示 30 场，点击“显示更多”只展开已下载内容。返回 200 场时明确提示可能截断。可从联赛目录或全站搜索进入联赛，用 `competition` 单独查该日。该查询也受 200 场上限约束。没有数据时不会逐联赛或逐日扫描。
- `search` 的 `q` 至少 2 字符，`limit` 默认 8、最大 20。OpenAPI 共享 `Limit` 为 1–50，默认 10。开发者门户对球队列出更窄的 1–30，因此请求 20。球队回包可能按比赛分组返回更多条目，本站按实际数组展示。
- 文档另列 `/api/v1/matches/` 的近期比赛，`/api/v1/h2h/` 的交锋记录（`team1, team2`，`limit` 默认 20、最高 50），`/api/v1/bracket/` 的杯赛对阵（`sport, slug`），以及 Widget 球员和追踪资源。本站不调用这些接口。篮球榜单等非足球资源不在范围内。
- [官方足球说明](https://sportscore.com/developers/football-api/) 指出，大联赛可追溯至 2010 年，早于 2026-04-11 的比赛通常只有比分。没有保证所有比赛都有进球者、换人、控球率、阵型或射门数据。没有订阅推送、逐场积分影响或可指定历史赛季的统一契约。本项目不推算赛季排名变动，不提供伤停、转会、球员评分、实时视频或完整全球联赛索引。积分榜与射手榜按当前接口返回值显示，切换赛程日期不会把它们切到历史赛季。
- UI 词条、常见事件、技术统计和状态在 `src/i18n.ts` 中维护。球队、联赛、国家和球员保留数据源名称，这些端点没有约定的双语名称字段或语言参数。未认识的事件和统计标签保留原文。

### 请求额度、缓存与刷新

[条款](https://sportscore.com/developers/terms/)给出的免费额度约为每个 IP 每 24 小时 10,000 次，可能有更严格的共享限制。OpenAPI 还提到匿名约 15 次／秒、注册密钥可提高速率。不要将突发速率当作日额度。服务端通常缓存约一分钟，足球说明给出直播列表约 60 秒、单场约 30 秒、榜单约 5 分钟的更新粒度。

| 数据 | 本地有效期 | 自动更新 |
| --- | --- | --- |
| 有直播的列表或单场 | 60 秒 | 仅实时页、状态为 live 的单场详情每 60 秒更新 |
| 未开赛、当日空列表、未决比赛 | 5 分钟 | 无 |
| 全部完赛、常规历史数据 | 6 小时 | 无。混合列表优先采用活跃比赛的短缓存 |
| 球队、积分榜 | 5 分钟，球队含直播时 60 秒 | 无 |
| 射手榜、助攻榜、搜索结果 | 30 分钟 | 无 |

- `src/api/client.ts` 按完整路径和参数合并并发请求，限制同一页最多 2 个请求执行。内存最多 40 项，`sessionStorage` 最多 16 项，过期重取失败时可显示 24 小时内的旧值，明确标记上次缓存。更新时间是浏览器收到有效响应的时间，不是官方进球发生时间。手动刷新在距成功不足 15 秒时复用缓存。
- `src/api/useFeed.ts` 采用上次成功时间计算下一次刷新。后台标签、离线或离开当前页面暂停自动刷新，恢复可见后只补一次到期请求。没有直播、比赛完场或报错就停止。页面重新进入或手动刷新可再次读取。搜索显式提交，详情按路由拆包，图片和靠下的侧栏接近视口才加载。收藏不会触发批量查询。
- 每次实际尝试都计数，含重试。浏览器用本小时和前 24 个整点桶作保守保护，到 9,000 次会暂停新调用。它不能读取服务端 IP 用量，无法原子合并所有标签、设备或同一出口的其他应用。清除存储也不会重置提供者额度。
- 官方 OpenAPI 明列 `400`（如缺少比赛参数）和 `404`（如目标不存在），错误结构可能为 `{ "error": "…" }`。客户端另防御性处理 401/403、429、5xx、非 JSON、格式错误、网络失败和 12 秒超时。只对 502/503/504 等待约 1.2–1.7 秒后重试一次。失败的同一请求自动冷却 15 秒。429 不重试，按可见的 `Retry-After` 等待且至少 60 秒，未提供或跨域不可读时暂停 5 分钟。界面展示错误类型和可用的状态码，不回显响应正文或凭证。列表、榜单等独立显示失败。
- **估算**按未命中缓存、没有错误计算。手机首屏只看赛程通常 1 次，桌面含两张榜单约 3 次。切换两天、再点开三场比赛合计约 6–8 次。停留实时页 90 分钟约 91 次列表请求，榜单另计最多 2 次首次加载。实时单场看 90 分钟约 91 次。连续 24 小时单页有直播约 1,441 次轮询含初次。20 个同出口用户各看 90 分钟并加载两榜约 1,860 次。图片、静态资源和浏览器 CORS 预检未计入这些 JSON 请求估算。

## 浏览器身份与密钥

程序名固定为 `Pitchline`。请求层通过标准 Headers API 提交 `User-Agent: Pitchline/1.0`。浏览器最终控制该请求头，[MDN 说明](https://developer.mozilla.org/en-US/docs/Glossary/Forbidden_request_header)记录了 Chrome 在 Fetch 中会静默移除自定义值。因此纯静态网站不能保证上线请求一定包含自定义 UA。[SportScore 开发者门户](https://sportscore.com/developers/)明确允许 Widget 请求带 `src=Pitchline`。这是官方提供的可选应用标识，不能保证等同于专属 UA 配额。对没有说明支持 `src` 的 v1 路径，沿用官方浏览器 Fetch 示例的参数，不拼接额外身份字段。没有尝试绕过平台限制。

1. 通常保留默认设置即可。需要覆盖时，将 `.env.example` 复制为 `.env.local`，修改后重新启动开发服务器或重新生成静态文件。
2. `VITE_SPORTSCORE_ORIGIN` 是不带路径的 HTTPS 来源，默认 `https://sportscore.com`。`VITE_SPORTSCORE_PUBLIC_KEY` 默认为空。只在服务商明确允许公开分发且确实需要时填写可公开的值。项目只向官方来源发送可选的 `X-Api-Key` 请求头，不把它放在 URL 中。详见[官方注册说明](https://sportscore.com/developers/api/key/)。
3. **所有 VITE_ 变量都可能被打入公开 JavaScript**。`.gitignore` 只能防止本地文件误提交，GitHub Actions Secrets 也无法保密已经注入浏览器的密钥。提供的工作流不需要配置任何 SportScore 密钥。
4. 如果合同必须保密密钥、确保专属 UA 或统一控制整个出口额度，应继续采用匿名版或另行部署持有密钥的受控网关，由网关鉴权、设置程序名、缓存和限流。后者超出纯静态约束，本项目不包含、也不依赖这种服务。若提供方关闭 CORS 或服务不可用，浏览器只能提示错误或展示旧缓存。

## GitHub Pages

1. 解压后将 `pitchline/` 内的项目内容置于仓库根目录，包括 `.github/workflows/pages.yml`、`.env.example` 和 `package-lock.json`。默认分支为 `main`，其他分支名需同步改工作流。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**，确认仓库允许 Actions 和 Pages。
3. 推送至 `main` 或在 Actions 中手动执行 **Publish Pitchline**。工作流在独立构建机执行 `npm ci`、测试和打包，上传 `dist/`，由 Pages 部署。运行期全是静态文件。也可把自行生成的 `dist/` 内容发布到专用的 Pages 分支根目录。
4. 访问 `https://<用户>.github.io/<仓库>/`。`vite.config.ts` 使用 `base: './'`，样式、动态模块、图标和背景资源支持项目子路径及根域。路由使用哈希，浏览器刷新只请求实际存在的入口，无需服务器重写或 404 跳转脚本。

| 页面 | 可直接附加在网站根 URL 后的路由 |
| --- | --- |
| 比分与历史日期 | `#/scores`、`#/scores?date=2012-05-13` |
| 实时、联赛、收藏 | `#/live`、`#/leagues`、`#/favorites` |
| 比赛 | `#/match/k82rekhgd4njrep` |
| 联赛 | `#/league/english-premier-league?tab=standings` |
| 球队 | `#/team/arsenal` |

参考 [Vite 静态部署说明](https://vite.dev/guide/static-deploy.html#github-pages) 和 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 维护与验证

- React、TypeScript、Vite、Lucide React。`src/api/` 负责接口定义、结构校验、缓存和刷新，`src/data.ts` 定义领域对象、日期与搜索，`src/router.ts` 处理哈希，`src/state.tsx` 与 `src/storage.ts` 管理偏好。`src/components/` 是可复用控件，`src/views/` 包含页面。
- 交付前执行了 TypeScript 无输出检查和 10 项单元测试。用 Chromium 在本地开发服务器检查桌面与手机视图、官方接口读取、详情刷新和路由，并用测试拦截模拟网络、超时、空列表和限流。交付范围仅为源码，未执行生产打包、产物预览或线上部署。发布后建议实际打开上述三种详情 URL，分别刷新、前进和后退，检查静态资源路径及跨域请求。
- 字体 Public Sans 根据 SIL OFL 1.1 使用，许可随 `public/OFL.txt` 提供。图标使用 [Lucide](https://lucide.dev/license)。队徽、赛事标志和球员图片使用接口提供的 HTTPS 地址，权利归各自权利人所有，未将这些图片打包。`public/mark.svg` 为本项目标识。
- 通用球场图 `src/styles/stadium.webp` 通过内置 ImageGen 生成并压缩，仅作装饰，不代表具体赛事的举办场地。生成提示词如下。

> Create one ultrawide landscape photograph, 3:1 panoramic composition. Realistic football stadium on game night, symmetric immersive pitch-level view looking across from the halfway line, luminous cool white floodlights raking diagonally from the top left and right edges, dramatic rows of densely packed shadowy spectators and tiny highlights at the sides, dark petroleum teal sky and architecture in the middle above a thin strip of lush emerald striped turf in the bottom 20 percent. Premium European sports broadcast photography, subtle mist in the beams, rich dark cyan-green shadows with natural film grain. Keep the central area clear and dark for a scoreboard overlay added later. No text, no graphics, no logos, no signage, no foreground people, no players, no ball, no scoreboard. Full bleed, no border.
