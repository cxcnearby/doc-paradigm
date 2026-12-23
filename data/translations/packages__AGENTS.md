
这些套件特定规则补充了全重播[conventions](../AGENTS.md#conventions)。 。 。 。

- ** Plugin 导出:** 服务包默认-导出其服务类别;功能插件命名-导出`name` / `inject` / `Config` / `apply`没有默认导出。 混合表单使加载器丢弃函数插件的命名空间( M)[postmortem](../docs/postmortem/0001-acp-default-export-drops-inject.md). (原始内容存档于2018-09-26).
- ** 可选服务的使用 phải`ctx.get(name)`** 储备金`ctx.<name>`用于宣布的注射; 属性代理对地形有敏感认识,同时严格`ctx.get`阅读全球服务商店[postmortem](../docs/postmortem/0001-acp-default-export-drops-inject.md). ) (中文(简体) ).
- ** 生产可见插件需要通过装货机和应用程序/进程进行REAL组合测试**;手建`ctx.plugin(...)`套房不足([testing policy](../docs/testing.md#test-the-real-entry-path)) (中文(简体) ).
- ** 发起人拥有的私人链条产生,然后捕获。 ** 低于`ctx.agents.withInitiator()`,在每个管弦乐条目中恢复代理,从`agent.session`,并让当地操作人员关闭它。 保留`Agent`and  and  and  and  and  and  and  and  and  and 向会员国提供  and  and  and  and  and  and  and  and  and  我爱  and  and  and  and  and  and  and  and  and  and 长 长 长 长 长 长 长 长 长 长 长 长 长 长 长 长 长 长 ,               对上述                                                              明天                   提供关于             的良好                                     和平建设      `Session`明确在生命周期、会话记录、服务、权威、工人/过程、持久性和线条界面;不要拓宽叶帮助器。`Session`至 国 家`Context`仅仅隐藏参数(与各国将与参数相对应)[rationale](../.agents/notes/implemented/architecture/2026-07-15-agent-initiator-scope.md)).  .
- ** 代表一个与一个生命周期控制器或交易同步的操作。 ** 单独的准备状态、取消状态、处置状态、保留状态或哨兵状态要求有一个独立的拥有者或定居点;否则,在保留回滚、回调封装和精准状态的同时将其折叠。
- ** 所有现有消费者的设计服务定义。 ** 在消费者或供应商中保持工具-schema、装载机、UI、运输以及特定供应商的行为;不要让消费者支配服务合同([capability seam](../docs/glossary.md#capability-seam)) (中文(简体) ). 反向嗅觉:使用一个内部呼叫器的公共服务方法——通过私人能力关闭(`RunCodeBridgeOptions`) (中文(简体) ).
- ** 需要现有业主和需要。 ** 他会把每个抽象的,状态的机器,选项,防伪的复制品,以及兼容性路径绑到当前合同或生产消费者身上,并将行为保留在自己的插件或服务中.
- ** 公共选择需要证据。 ** 可配置性并不能证明不支持的默认,公共操作集,格式,或导入的外部概念是合理的. 使用当前消费者的证据或前述相关条文;否则则要求从根本上确定价值或推迟选择。遵从
- ** 给共享国有拥有者。** 在服务或实例上悬挂共享状态 。 模块级缓存、 单子系统、 环流系统、 环流系统、 环流系统、 环流系统`WeakMap`,或一个`Symbol.for` / `globalThis` / `window.__X__`隐藏该所有者; 没有添加新的全局`current`, `active`,或`selection`,并取自当前范围。
- ** 将业务规则保留在自己的包里。 ** 运行时间、控制器、管理器、网关或API调度层带有通用的管弦;业务分支属于一个独立的包,并通过登记表面或预测数据附载([where new behavior goes](../docs/architecture.md#where-new-behavior-goes)) (中文(简体) ).
- ** 从模型的角度写出示范合同。 ** 提示、工具计划、结果和诊断只包含与任务有关的概念,而不是UI、运输或执行词汇。 通过快照或端到端的覆盖,平稳的模型可见文本逐字记录和动态行为.
- ** 在行动中执行决定。 ** Schema省略,即时过滤,外观,包装,以及听者命令等直接或候补调用者可以绕过它们时,不执行;通过执行者测试拒绝.
- ** 只在其承诺点的波兰状态。 ** 仅在操作成功后发送每个通知和更新生成状态;从一个权威来源获取缓存,提示,UI回响,重播,查询视图.
- ** 用户查询遵循[Client search rule](client/AGENTS.md#search-and-filter),** ,** ,*,*,*,*,*,*,*,*,*,*,*,*
- ** LLM 提供者配置修改[models guide](../docs/user/guide/providers.md)** 及其中文配对在同一PR,包括Models-page行为,诊断,和发现.
- ** 与结果完全一致。 ** 执行字节、符号、项目和时限,以了解包括包装和元数据在内的完整释放或保留值;测试微小和精确的界限、超大小的单块和多字节字节界限。
- ** 登记捐款证明** 已经过高温和气温安全测试([testing policy](../docs/testing.md#tiers)) (中文(简体) ).
- **Specs同时运行**;拥有 我知道的每个端口、路径和儿童过程都通过拆解([execution model](../docs/testing.md#how-specs-execute)).

[Naming rules](../docs/cookbook/adding-a-package.md#name-the-role-that-exists):

- ** 软件包配置:** 遵循汇总和分页规则[development.md](../docs/development.md#typescript-project-layout).
- `src/types.ts`仅包含类型 – 没有运行时代码 。
- 测试值`tests/`没有`src/__tests__/`。 。 。 。
- 更新有行为变化的README和JSDoc软件包合同([prose standard](../.agents/skills/dsh-prose-standard/SKILL.md); 组 READMEs 链接其子系统页面或引用[exemption](../scripts/verify-subsystem-pages.ts)曰. ..
- 跟着[package README contracts](README.md#package-readme-contracts)和[adding-a-package](../docs/cookbook/adding-a-package.md#4-write-the-package-readme)示范经验和已知限制。
