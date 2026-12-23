# AGENTS.md — Web 客户端栈

适用于 `packages/client/*`（dsh Web GUI 的浏览器侧）及其构建入口 `apps/web` 的规则。它们补充仓库级 [约定](../../AGENTS.md#conventions) 和 [包规则](../AGENTS.md)。改动对应层之前，先阅读 [Web 客户端架构](../../docs/subsystems/web-client.md)、[Slots 说明](../../docs/subsystems/slots.md)、[对话](../../docs/subsystems/conversation.md)、[客户端组件规则](../../docs/defensive-patterns/client-components.md) 和 [对话与会话规则](../../docs/defensive-patterns/conversation-and-session.md)。

此处的包使用目录前缀 `@deepseek-ai/dsh-client-<name>`。

## Slot、响应式与组件纪律

[客户端组件规则](../../docs/defensive-patterns/client-components.md) 和 [Slots 说明](../../docs/subsystems/slots.md) 负责以下评审规则：窄注入、组件从不看见 `ctx`/React 上下文/手工订阅、禁止 ReactNode props、稳定的函数组件、存储边界、`useResource`、`useLayoutEffect`/effect 禁令、key 身份，以及共享层隔离。客户端特有的长期约束如下：

1. **注册与 slot 命名：** 扩展位置（`<domain>.<entry>.<hole>`）使用 `ctx.slots.register({ name, children?, store?, inject? }, Component)`，可复用装配使用 `ctx.slots.registerFactory()`（[适用范围](ui-slots/README.md#reusable-component-factories)）。只有外壳渲染 `'root'`。`children` 既是声明也是授权：渲染未声明的 slot，或声明重复项，都会在加载时失败。
2. **派生 props 与数据访问阶梯：** 组件 props 只能从五个派生份额取类型（`PropsRuntime<K>`、`PropsRenderSlots<S>`、`PropsRenderFactories`、`PropsStore<H>`、注入面；工厂使用 `Factory*PropsOf`），绝不要手写派生成员的类型。按以下顺序解析响应式数据：框架钩子（固定提供的钩子，以及通过 provide/inject 绑定的 `use<Name>`）→ 已声明存储（`useStore`/`actions`）→ 注入回调 → 需要新的框架扩展点时再提出。
3. **存储测试路径：** 导出 `createXXXStore()`，并在 `apply` 内实例化句柄（绝不要使用模块级句柄）。生产代码绝不在注册之外调用工厂或 `.create()`；单元测试直接调用 `.create()`，作为无需额外机制的路径。
4. **跨领域值例外：** UI 领域共享 JSON 兼容数据和回调。已记录的例外：工具 `args` 可以携带惰性参数读取器（当观察到的答案变化时重新发布），以及瞬时的文件读取/文档预览载荷可以携带只读 `Uint8Array`（在 Worker 传输前复制，绝不持久化到布局或会话 JSON 中）。
5. **可观察身份与重新发布：** 同时保持源对象身份（钩子绑定按源缓存）和未变化快照的引用身份稳定。谁重建了已发布的值，谁就在同一步骤通过同一源重新发布它；迟到的注册在注册过程中通知仍存活的消费方。

## 导出纪律（客户端插件包）

UI 插件包的 `/client` 入口是其公开浏览器 API，而不是便利再导出入口（不要把这些规则复述为逐文件注释）：

1. **除 Cordis 加载所需之外不导出任何值：** `apply` / `inject`（以及存在时的 `Config`），加上仅被组件按类型消费的存储工厂（`ReturnType<typeof createXXXStore>`），以及共享类型。组件、纯辅助函数、常量和存储句柄保持内部；新增任何值导出都需要用户签字确认。`immediately` 插件包 `ui-slots`、`ui-primitives` 和 `ui-dockkit` 上的值导出是正在收缩的历史例外，不能当作先例。
2. **同包测试直接导入内部实现**（`../src/client/...` 或 `./src/*`）。绝不要为了让测试通过编译而扩大公开 API。
3. **功能插件 MUST NOT 在运行时导入或再导出另一个功能插件的值，并且 MUST NOT 声明 `dsh.client.external` 来获取它们。** 声明使用 `import type`，行为使用注入的 Cordis 服务，UI 使用 slot；两者都不适用时，再提出这个问题。共享运行时代码只能放在狭窄的静态所有者中（`client/store` 或浏览器安全的 `util/` 包），绝不能放进 `ui-slots`、`ui-primitives` 或 `ui-dockkit` 的值导出；功能插件可以通过 `dsh.client.external` 请求一条 `packages/api/` 行，传输/生成的 API 装配保留其显式基础设施边。

## 分层红线

[Web 客户端架构](../../docs/subsystems/web-client.md#layers-and-ownership) 和 [共享层隔离](../../docs/defensive-patterns/client-components.md#each-shared-layer-keeps-its-own-isolation-level) 定义了数据对象层、渲染机制层和展示层。跨这些层不可协商的规则：

- **`rpcId` 严格双向：** 发起方生成，响应方回显，生成始终留在 `client/connection`（[Typert RPC 笔记](../../.agents/notes/implemented/architecture/2026-08-02-typert-remote-method-calls.md)）。
- **通知器发布纪律：** `notifyNow` 只用于用户手势的直接回显；结构更新使用微任务批处理的 `markDirty`。实时助手分片只通过会话事件源发布，并且绝不把会话快照标为脏（`../api/session-controller/src/client/sessions/notifier.ts`）。
- **Web 层是纯展示：** 任何纯视觉内容都不进入会话日志。工具卡片从原始调用/结果事件和已持久化的结果元数据派生，遇到未知或格式错误的数据时回退到通用形式。

## 依赖声明

NPM 段描述安装与开发关系；每个构建面独立决定其产物内容。[`verify-package-dependencies`](../../scripts/verify-package-dependencies.ts) 强制包段，[`verify-client-packages`](../../scripts/verify-client-packages.ts) 强制客户端加载和模块请求。

1. **匹配的 Cordis 对等依赖（peer dependency）：** 每个客户端包都在匹配的 `peerDependencies` 和 `devDependencies` 中保留 `@deepseek-ai/cordis`（包括静态包）。
2. **覆盖范围：** 覆盖每一个 `packages/client/` 包，以及任何在别处声明 `dsh.client` 的包（包括 `packages/experimental/`）。扫描全部宿主入口，包括在 `src/client/` 之外构建的非浏览器入口（Worker、子进程）；仅有 `./client` 导出本身不会选用此策略。
3. **浏览器边和类型边只放在 `devDependencies`：** 工作区/第三方客户端导入、仅类型导入、模块增强、TypeScript 项目引用、`dsh.client.inject`，以及仅元数据的对等依赖，都留在 `devDependencies`。
4. **宿主值导入需要已分类导出：** 宿主入口的工作区值导入，只有列入 `safeHostDependencyExports` 时才属于 `dependencies`；共享身份/有状态导出出现在 `peerRequiredHostExports` 中，并留在匹配的 `peerDependencies` 和 `devDependencies`。
5. **只有宿主运行时库属于 `dependencies`：** 仅浏览器使用的第三方代码留在 `devDependencies`（无论是内联进 `lib/client.js`，还是由 Vite 为静态库合并；静态库的样式表随 `__$dsh_client_module_manifest` 传递）。分发的浏览器代码仍须披露许可证（[参考](../../.agents/notes/implemented/process/2026-08-26-published-dependency-faces.md)）。
6. **各构建面独立外部化：** 动态浏览器半边使用基线加上 `dsh.client.external`；静态链接面把每个裸说明符都外部化；Node 面外部化生产 `dependencies`（[`tsdown.client.ts`](tsdown.client.ts)）。
7. **封闭的已发布载荷：** `files` 覆盖每一个相对运行时导入和发出的资产（由 `publint` 检查）。
8. **仅根目录的 React 类型：** `@types/react` 和 `@types/react-dom` 只属于根 `package.json` 的 `devDependencies`（包本地 pnpm 链接会拖慢 JSX 检查）；包在导入时仍要声明 `react` 和 `react-dom`。
9. **包资产：** 把资产放在 `src/client/assets/` 下（相对 `import` 或 CSS `url()`，扩展名为 `.svg`/`.png`/`.webp`/`.jpg`/`.jpeg`/`.woff2`/`.woff`/`.ttf`/`.otf`），或放在导入的依赖样式表内（发出到 `lib/assets/vendor/<dep>/`；`@font-face` 只保留其第一个 `url()`）。在 `exports` 中声明 `"./assets/*": "./lib/assets/*"`，并在 `files` 中声明 `lib/assets`（[资产路由](modules/README.md)）。

## 构建期浏览器环境

客户端代码可以静态读取 `process.env.DSH_CLIENT_*`（公开产物内容，不做动态查找或枚举；未设置的名称解析为 `undefined`）。Vite、动态 tsdown 捆绑包和客户端 Node 半边共享同一组构建值（`dev:web` 把它们提供给源码宿主启动）。完整构建会写入一份摘要记录，由发布打包和已构建 Web 测试校验；构建后会变化的值使用运行时配置。

## 共享模块与模块图

[`web/src/platform.ts`](web/src/platform.ts) 集中维护 `PLATFORM_MODULES`（Cordis、Zod 和 `client/store` 由外壳播种；React、React DOM 和 TanStack Virtual 由 `ui-react` 提供；`ui-slots`、`ui-primitives`、`ui-dockkit` 按包名解析）以及 `PRELOADED_CLIENT_EXTERNALS`（除非某条动态行的工厂必须在外壳启动前到达，否则为空）。

1. **隐式基线外部项：** 从 `dsh.client.external` 中省略 `PLATFORM_MODULES` 条目。
2. **限定范围的 `dsh.client.external`：** 保留给基础设施、传输或生成装配（功能插件只能请求 `packages/api/` 行）；请求 `<specifier>` 也覆盖 `<specifier>/client`。
3. **未声明即私有副本：** 非基线第三方库可以私下捆绑；`import type` 不产生模块请求。
4. **供应方形式：** 一次请求解析为动态行 id、外壳静态键，或某个 `immediately` 捆绑包入口注册的 `provides` 中列出的 id。`provides` 仅限于 `ui-react`：功能插件从不提供模块 id，并且没有 `dsh.client.provide` manifest（元数据清单）字段。
5. **双侧校验：** 构建预设拒绝未声明的工作区值导入；[`verify-client-packages`](../../scripts/verify-client-packages.ts) 拒绝格式错误/冗余请求、缺失供应方、同步环，以及配置错误的平台模块；外壳拒绝 `react`/`react-dom` 导入（[`reject-react.ts`](../../apps/web/reject-react.ts)）。
6. **包内分片：** 源码 `import()` 会拆出分片，其同步的分片间 require 出现在注册 `deps` 中（一并预取；入口所需分片合并进入口）。分片不得导入包入口，并且 `deps` 从不跨包。
7. **`provides` 预设选项：** `clientBundle(dir, libEntry, { provides: { '<id>': 'src/client/<file>.ts' } })` 仅为 `immediately: true` 的包发出按 id 划分的分片（`ui-react` 是唯一使用者）。

<a id="hand-written-package-roots"></a>
### 手写包根

`ui-slots`、`ui-primitives` 和 `ui-dockkit` 是 `immediately: true` 的动态插件包，带有手写宿主入口 `src/index.js`（空的 `apply`，没有 `src/index.ts`），根 `types` 复用 `lib/types/client/index.d.ts`，以兼容外部消费方。

- **仓库代码中始终通过 `/client` 导入它们：** [`verify-client-packages`](../../scripts/verify-client-packages.ts) 拒绝裸包根导入和增强，因为仓库内的根解析会命中宿主 `src/index.js`。

### 模块图位于 cordis DI 之下

Cordis 服务 `inject`（运行时 fiber 等待、可替换提供方、允许环）和模块图 `external`（同步物化 `require`，不满足则立即抛出，单一模块身份，拒绝环）是不同层，并且与仅作信息的 `dsh.client.inject` 分开。`loader.internal = modules` 在 Cordis 激活其上的 fiber 之前，按拓扑顺序排列模块工厂。`packages/client/web` 是非 Loader 外壳，它播种 Cordis、Zod 和 `client/store`，并且不导入 React。

## 对话节点纪律

遵循 [对话](../../docs/subsystems/conversation.md) 和 [对话与会话规则](../../docs/defensive-patterns/conversation-and-session.md)。为每个 Chat 业务功能注册一个 `ConversationNodeDefinition` 及其带键的 `conversation.chat.node` 渲染器（绝不要向 `Session`、`SessionManager` 或共享列表/席位组件添加功能开关）。`match(event)` 只读取当前 `SessionEventLike`，多输入上下文共享一个稳定业务 id，并按确定性 `seq` 回放，打包行只更新（同时实现标量和 `chunkrow/*` 分支，且不展开成员），追加热路径从不扫描完整事件窗口（在 State 中累积，并通过 `buildLocationData()` 发布同一轮次/步骤的事实）。

## 目录体制（插件包）

一个 UI 功能 = 一个插件包（`src/client/` 浏览器半边）。多领域包隔离各领域（`contract/` 共享 API、互不交叉导入的领域文件夹、单一跨领域 `apply.ts`；由 `scripts/verify-client-domain-graph.ts` 强制）。在 `apply` 中通过 `slots.register` / `slots.registerFactory` 注册，绝不要使用模块级副作用。

## 样式与本地化

遵循 [docs/web-styling.md](../../docs/web-styling.md)（`ui-theme/src/styles/` 中共享的 `--dsw-*` token、CSS Modules + `clsx`、禁止字面颜色/组件库/Tailwind、英文代码注释）、[dsh-client-ui-ux](../../.agents/skills/dsh-client-ui-ux/SKILL.md) 和 [dsh-responsive-ui](../../.agents/skills/dsh-responsive-ui/SKILL.md)。菜单（包括自定义 listbox，所列 schedule 容器除外）使用 `Menu` 或 `MenuSurface`，并保持共享的透明度和模糊（[组件规则](../../docs/web-styling.md#component-rules)）。

UI 文案遵循根目录 [locale 拥有的文案规则](../../AGENTS.md#conventions)（`verify-client-ui-i18n`）：不含 Cordis 的 primitive 要求完整的标签 props，并且不拥有回退文案；用户/模型/线路数据保持原文；内部匹配使用判别字段或稳定 id，而不是本地化文本。

## 搜索与过滤

用户对列表的搜索查询遵循同一条规则，因此同一查询在每个列表中都能找到同一项。与上面的内部匹配不同，用户查询匹配读取本地化文本：

- 行显示当前 locale；匹配覆盖该值携带的每一种语言。`LocalizedText` 携带其全部语言；通过 `t()` 解析的文本只携带当前语言。
- 匹配覆盖一行显示的文本，或用户可以复制的文本：名称、标题、标签、描述和 id。默认高亮跨越多个来源的菜单，例如 `/` 菜单，只匹配名称和标签，因此某一组中的描述命中不能从另一组已匹配的名称那里抢走 Enter。
- 名称、标题、标签和可读 id 按子串匹配，或按从词首开始的模糊子序列匹配，因此 `cpt` 能找到 `compact`。描述、提示词、路径，以及 UUID 这类不透明 id，只按连续子串匹配。匹配忽略大小写、全半角和变音符号，并且每个以空格分隔的词都必须匹配。
- 结果先按名称前缀排序，再按名称子串、模糊名称、文本子串；同等匹配保持列表自身顺序。
- 分面选择，例如状态、类别或标签过滤，保持精确匹配。

该规则覆盖在内存中过滤的列表，包括向客户端列表提供候选项的宿主搜索，例如 `@` 会话候选项；[`TextSearchIndex`](../util/text-search/README.md) 为两者实现该规则。由自有索引支撑的搜索保留其匹配器：会话内容搜索在会话文本上运行字面 SQLite 全文词项，插件市场在宿主上对其分页索引排序。侧栏的标题、Workspace 和 id 匹配遵循此规则；只有其内容结果使用全文匹配器。

## 测试与本地检查阶梯

遵循 [docs/testing.md](../../docs/testing.md)。组件规格使用首行 `// @vitest-environment jsdom` pragma，用真实 props 或受驱动的 fixture（测试前置数据）运行时渲染，并断言用户可见行为（而不是类名、钩子内部或渲染次数）；不可达的防御分支需要 `/* v8 ignore -- <reason> */`。运行覆盖你改动的最窄一级：

1. **每一次 GUI 代码改动：** `pnpm run test:gui`（快速内环；无浏览器/服务器）。
2. **影响已装配浏览器或可见 UI/对话输出的改动：** 还要运行 `DSH_SNAPSHOT=replay pnpm run test:web`（只有确认输出变化是有意的之后才用 `refresh`；用带 key 的 `record` 重新录制）。
3. **开 PR（Pull Request）之前：** 用 [dsh-pre-push-checks](../../.agents/skills/dsh-pre-push-checks/SKILL.md) 选择窄检查。

如果 `test:gui` 在未改动的代码上失败，既不要静默修复，也不要忽略它，而要在交接中报告。

## 新插件包清单

参考示例：`ui-workspace`（完整）、`ui-sidebar` / `ui-user-questions`（最小）。编写可复用控件之前，先检查 [ui-primitives 目录](ui-primitives/README.md#component-catalog)。局部 UI 改动按根目录 [AGENTS.md](../../AGENTS.md#conventions) 豁免 Agent Note；只有持久的跨包或架构决策才写 Agent Note。

1. **包骨架：** `package.json`（`@deepseek-ai/dsh-client-<name>`，导出 `.`/`./client`/`./src/*`/`./package.json`，可选 `./assets/*`、`dsh.client`、`files`）、`tsconfig.json`（扩展 `tsconfig.base.client.json`）、`tsdown.config.ts`（`clientBundle(import.meta.dirname, ['lib/types/index.js'])`）、`src/index.ts`（空的 node 半边 `apply`）、若使用 CSS Modules 则提供 `src/css-modules.d.ts`，以及 `README.md`。
2. **三项必需注册：** `tsconfig.client.json` 的 `references` 条目；`packages/bundle/web-app/cordis.patch.yml` 中的 `dsh.client` 行；`packages/bundle/web-app/package.json` 中的依赖。
3. **`dsh.client` manifest：** 必须有 `platform: 'web'` 和 `./client` 导出；`immediately: true` 仅用于第一阶段预取的基础设施；`inject` 边仅作信息（激活顺序由 Cordis 服务 `inject` 决定）；非基线 `external` 为动态供应方排序（[共享模块](#shared-modules-and-the-module-graph)）。
4. **跨包 slot：** 使用 `ctx.slots.inject(name, () => ctx.slots.register(...))`（返回一个生成器，产出每一次注册，以便原子回滚多次注册）；向未声明 slot 做裸 `slots.register` 会抛出。
5. **探测 `dsh web` 之前先捆绑：** 运行 `pnpm --filter <pkg> bundle`；注册表提供的是 `lib/client.js`，不是源码。
6. **核验声明：** 对照 [依赖声明](#dependency-declaration) 和 [共享模块](#shared-modules-and-the-module-graph) 检查每一条边。
