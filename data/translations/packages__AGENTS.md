# AGENTS.md — Harness 包

这些包专用规则补充全仓库的[约定](../AGENTS.md#conventions)。

- **插件导出：** 服务包默认导出其服务类；函数插件具名导出 `name` / `inject` / `Config` / `apply`，并且没有默认导出。混用这两种形式会使 Loader 丢弃函数插件的命名空间（[事故复盘](../docs/postmortem/0001-acp-default-export-drops-inject.md)）。
- **可选服务使用 `ctx.get(name)`。** 把 `ctx.<name>` 留给已声明的注入；属性代理对拓扑敏感，而严格的 `ctx.get` 读取全局服务存储（[事故复盘](../docs/postmortem/0001-acp-default-export-drops-inject.md)）。
- **产品可见插件需要一次真实组合测试**，经由 Loader 与应用/进程启动；手工构建的 `ctx.plugin(...)` 套件不够（[测试策略](../docs/testing.md#test-the-real-entry-path)）。
- **由发起方持有的私有链先派生，再捕获。** 在 `ctx.agents.withInitiator()` 下，于每个编排入口恢复 Agent，派生 `agent.session`，并让操作局部的辅助函数闭包捕获它。在生命周期、会话日志、服务、权限、worker/进程、持久化与协议接口处保持 `Agent` 与 `Session` 显式；不要仅仅为了隐藏一个参数，就把叶子辅助函数从 `Session` 放宽到 `Context`（[理由](../.agents/notes/implemented/architecture/2026-07-15-agent-initiator-scope.md)）。
- **用一个生命周期控制器或事务表示一次异步操作。** 独立的就绪、取消、dispose（资源释放）、预留或哨兵状态需要独立的所有者或结算点；否则在保留回滚、回调遏制与完全停稳的前提下把它折叠进去。
- **为所有当前消费方设计 Service Definition。** 把工具 schema、Loader、UI、传输以及提供方特定的行为留在消费方或提供方；不要让某一个消费方支配服务约定（[能力 seam](../docs/glossary.md#capability-seam)）。反向异味：只有一个内部调用方的公开服务方法——改为传入私有能力闭包（`RunCodeBridgeOptions`）。
- **要求当前所有者与需要。** 把每一项抽象、状态机、选项、防御性拷贝与兼容路径绑定到当前约定或生产消费方，并把行为留在负责它的插件或服务中。
- **公开选择需要证据。** 可配置性并不能证明不受支持的默认值、公开操作集合、格式或引入的外部概念是合理的。使用当前消费方证据或相关先例；否则要求显式取值，或推迟该选择。
- **给共享状态一个所有者。** 把共享状态挂在服务或实例上。模块级缓存、单例、全局 `WeakMap`，或 `Symbol.for` / `globalThis` / `window.__X__` 旁路会隐藏该所有者；不要新增全局 `current`、`active` 或 `selection` 单例，而是从当前作用域派生上下文。
- **把业务规则留在它们自己的包中。** 运行时、控制器、管理器、网关或 API 分发层承载通用编排；业务分支属于独立的包，并通过注册表面或投影数据接入（[新行为放在哪里](../docs/architecture.md#where-new-behavior-goes)）。
- **从模型的视角撰写面向模型的约定。** 提示词、工具 schema、结果与诊断只包含与任务相关的概念，而不是 UI、传输或实现词汇。把稳定的、对模型可见的文本逐字固定，并通过快照或端到端覆盖固定动态行为。
- **在做出决策的那次操作中执行该决策。** 当直接或替代调用方可以绕过时，schema 省略、提示词过滤、外观层、包装层与监听器顺序都不是执行；通过执行器测试拒绝。
- **只在提交点发布状态。** 仅在操作成功之后发出每一条通知并更新派生状态；从同一个权威源派生缓存、提示词、UI 回显、回放与查询视图。
- **用户搜索遵循[客户端搜索规则](client/AGENTS.md#search-and-filter)，** 包括为客户端列表提供数据的 Host 搜索。
- **LLM（大语言模型）提供方配置变更在同一个 PR（Pull Request）中更新[模型指南](../docs/user/guide/providers.md)** 及其中文配对，包括 Models 页行为、诊断与发现。
- **对完整结果施加界限。** 在已知完整发出或保留的值（包括包装层与元数据）之处执行字节、token、条目与时间限制；测试极小与恰好的限制、超大的单个分片，以及多字节的字节限制。
- **注册表贡献用 HMR（热模块替换）安全测试证明 dispose**（[测试策略](../docs/testing.md#tiers)）。
- **Specs 并发运行**；每个端口、路径与子进程都要在 teardown 时由负责方收尾（[执行模型](../docs/testing.md#how-specs-execute)）。

[命名规则](../docs/cookbook/adding-a-package.md#name-the-role-that-exists)：

- **包 tsconfig：** 遵循 [development.md](../docs/development.md#typescript-project-layout) 中的聚合与拆分面规则。
- `src/types.ts` 只包含类型——没有运行时代码。
- 测试位于包级的 `tests/` 下，而不是 `src/__tests__/`。
- 随行为变更更新包 README 与 JSDoc 约定（[文字标准](../.agents/skills/dsh-prose-standard/SKILL.md)）；组 README 链接其子系统页面，或引用一项[豁免](../scripts/verify-subsystem-pages.ts)。
- 模型体验与已知限制遵循[包 README 约定](README.md#package-readme-contracts)与 [adding-a-package](../docs/cookbook/adding-a-package.md#4-write-the-package-readme)。
