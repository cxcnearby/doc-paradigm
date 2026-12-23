#AGENTS.md — 网络客户端的后端

议事规则`packages/client/*`(dsh网页图形界面的浏览器侧面)加上其构建条目`apps/web`。它们补充了全新[conventions](../../AGENTS.md#conventions)的职权[package rules](../AGENTS.md)读取[Web Client architecture](../../docs/subsystems/web-client.md), [Slots](../../docs/subsystems/slots.md), [Conversation](../../docs/subsystems/conversation.md), [Client component rules](../../docs/defensive-patterns/client-components.md),以及[Conversation and Session rules](../../docs/defensive-patterns/conversation-and-session.md)在更改相应的层之前。

这里的软件包使用目录前缀`@deepseek-ai/dsh-client-<name>`。 。 。 。

□ 槽、反应和组件纪律

[Client component rules](../../docs/defensive-patterns/client-components.md)联合国[Slots](../../docs/subsystems/slots.md)拥有狭义注射的检讨规则,组件从未增进`ctx`/反应上下文/手 警察订阅,无反应节点道具,稳定功能组件,存储边界,`useResource`, `useLayoutEffect`/效果禁止,关键身份,和共享让你们隔离. 客户特有的长期制约因素:

1. **登记登记和槽命名:**使用`ctx.slots.register({ name, children?, store?, inject? }, Component)`延期职位(`<domain>.<entry>.<hole>`和(或)`ctx.slots.registerFactory()`用于可重复使用的组件[applicability](ui-slots/README.md#reusable-component-factories)(原始内容存档于2017-09-仍旧). ). 贝壳能单枪匹马`'root'`. `children`既表示声明,又表示授权:使未申报的槽或宣布重复在装载时蛊惑。
2. ** 有效道具和数据存取阶梯:** 类型的组件道具完全来自5个衍生股份(`PropsRuntime<K>`, `PropsRenderSlots<S>`, `PropsRenderFactories`, `PropsStore<H>`,注入面部;`Factory*PropsOf`——从不使用手型衍生成员.的命令:框架钩(固定座椅+提供/注入)`use<Name>`——申报商店等同于`useStore`/`actions`• 重新发出呼吁
3. ** Store性别平等和增强妇女权能测试路径:**出口`createXXXStore()`和内部即时处理`apply`(从来没有模块级的手柄). 生产代码从来不叫工厂或`.create()`外部登记;单位测试呼叫`.create()`直接作为零机道.
4. **交叉域值例外:**UI域共享JSON兼容数据和回调. 已记录的例外:工具`args`可能携带懒惰的参数阅读器(在观察到的答案变化时重新发布),瞬态文件读/文件审查有效载荷可能携带只读`Uint8Array`(在工人调职前复制,从未坚持布局或会议JSON)。
5. **可观察身份和共和:**保持源对象身份(每个源装订为缓存)和不变的快照参考身份稳定. 与之相同的是,任何重建已公布的承担起价值的人都会通过同一来源重现,逾期登记ỉ通知现场消费者作为登记的一部分。

□所适用的导出纪律(客户端插件包)

该`/client`要在用户界面插件包的入口点是其公共浏览器 API,而不是便利桶(不要按每个文件的评论重复这些规则):

1. ** 也许我无法在Cordis装载需求之外输出任何值** -`apply` / `inject`(和`Config`加上按部件分类的商店工厂`ReturnType<typeof createXXXStore>`),和共享类型。 保存组件,纯助手,常数,并存储手柄内部;添加任何新的值导出需要用户签名. 出口价值`immediately`插件软件包`ui-slots`, `ui-primitives`预期将`ui-dockkit`是一个缩小的历史例外,而不是先例。
2. 同一包装的检验直接进口的内脏**(责任感)`../src/client/...`或`./src/*`.) (中文(简体) ). 永远不要将公开的 API 进行测试编译 。
3. ** 一个特性插件 MUST 不运行时间导入或再导出另一个特性插件的值, 而 MUST 不声明`dsh.client.external`* 本文件迟交。 使用`import type`用于声明,为行为注入 Cordis 服务,并为UI 插入槽;如果两者都不符合,则升级。 共享运行 我告诉你 共享运行时代码只属于狭义的静态所有者( S)`client/store`或浏览器安全`util/`软件包),从不 我想知道`ui-slots`, `ui-primitives`,或,视或`ui-dockkit`值在法律上导出; 特性插件可能要求`packages/api/`行经`dsh.client.external`,运输/生成的API组件保持其明确的基础设施边缘。

□ 层红线

[Web Client architecture](../../docs/subsystems/web-client.md#layers-and-ownership)和[shared-layer isolation](../../docs/defensive-patterns/client-components.md#each-shared-layer-keeps-its-own-isolation-level)定义数据对象、渲染机和演示层。 相互之间不可谈判:

- 你说什么?`rpcId`绝对是双向的:** 发起者薄荷,反应者和平和安全,薄荷留在`client/connection` ([Typert RPC note](../../.agents/notes/implemented/architecture/2026-08-02-typert-remote-method-calls.md)) (中文(简体) ).
- ** 通知出版学科:**`notifyNow`仅用于用户手势的直接回声; 结构更新使用微任务批复`markDirty`。通过会话活动发布的现场助理块只提供反馈,从不标记会话快照的脏(`../api/session-controller/src/client/sessions/notifier.ts`) (中文(简体) ).
- ** 网页层是纯粹的演示文稿:** 没有纯粹的视觉输入会话日志。 工具卡来自原始呼叫/结果事件和持续的结果元数据,在未知或错误的数据上回落到通用形式。

□ 依赖性声明

Npm部分描述安装和开发关系;每个建筑面独立决定其文物内容.[`verify-package-dependencies`](../../scripts/verify-package-dependencies.ts)执行软件包章节和[`verify-client-packages`](../../scripts/verify-client-packages.ts)执行客户端加载和模块请求.

1. ** 匹配 Cordis 对等器:** 每个客户软件包保留`@deepseek-ai/cordis`匹配时`peerDependencies`以便为《京都议定书》`devDependencies`(包括静态包).
2. ** 范围:**以利于`packages/client/`软件包和任何其它声明软件包`dsh.client`(包括:`packages/experimental/`已覆盖。 所有主机条目都经过扫描,包括外建的非浏览器条目`src/client/`(工人、儿童过程);a`./client`单导出不选择此策略。
3. **浏览器和类型边缘为`devDependencies`仅:** 工作空间/第三方 客户端导入,只类型导入,模块增强,类型脚本项目引用,`dsh.client.inject`,且只保留元数据端点`devDependencies`师曰.
4.**热值进口的进口需要分类出口:** 主机进入工作空间值进口属于以下类别:`dependencies`仅在列表中`safeHostDependencyExports`; 共享标识/状态出口出现在`peerRequiredHostExports`并保持匹配`peerDependencies`分类`devDependencies`。 。 见鬼。
5. ** 只有主机运行时的图书馆属于`dependencies`:** 只保留浏览器第三方代码`devDependencies`(是否内 内含)`lib/client.js`或由 Vite 合并,用于静态库,其样式表在`__$dsh_client_module_manifest`) (中文(简体) ). 分布式浏览器代码仍须披露许可证([reference](../../.agents/notes/implemented/process/2026-08-26-published-dependency-faces.md)) (中文(简体)各种不同的说法.
6. ** 独立外部性每张面:** 动态浏览器使用基线++`dsh.client.external`;静态链接面 将每个光谱外观;节点面 将生产外观`dependencies` ([`tsdown.client.ts`](tsdown.client.ts)没关系的
7. **的合作:**`files``publint`(原始内容存档于2018-09-26). ).
8. ** 仅循环反应类型:**`@types/react`增加 , 增加`@types/react-dom`只属于根`package.json` `devDependencies`(package- local pnpm 链接慢慢 JSX 检查); 软件包仍然声明`react`页: 1`react-dom`输入时。
9. ** 包装资产:** 将资产置于`src/client/assets/`(相对数)`import`胥`url()`,扩展`.svg`/`.png`/`.webp`/`.jpg`/`.jpeg`/`.woff2`/`.woff`/`.ttf`/`.otf`)或在导入的依赖样式 来吧,请输入`lib/assets/vendor/<dep>/`; `@font-face`只保留第一次`url()`) (中文(简体) ). 声明`"./assets/*": "./lib/assets/*"`提倡`exports`联合国`lib/assets`输入`files` ([asset route](modules/README.md)(原始内容存档于2017-03-09). ).

□  rồi的浏览器环境

客户端代码可以静态读取`process.env.DSH_CLIENT_*`(公共 原来为公共文物内容,无动态查询或查点;未设置名称决定`undefined`) (中文(简体) ). Vite,动态的tsdown捆绑,客户端节点减半共享相同的构建值(`dev:web`用于源主机发射。 完整构建写入一个通过在以下方面验证的文摘记录:发布包装和构建的Web测试;对构建后更改的值使用运行时配置.

□ 共享模块和模块图

[`web/src/platform.ts`](web/src/platform.ts)集中`PLATFORM_MODULES`(科尔迪斯、佐德和)`client/store`由贝壳种子 ; React, React DOM, 和 TanStack Virtual 目起草一份`ui-react`;`ui-slots`, `ui-primitives`, `ui-dockkit`按软件包名称解决)和`PRELOADED_CLIENT_EXTERNALS`(除非动态的工厂在壳体前到达)

1. ** 非法基线外部:** 省略`PLATFORM_MODULES`从`dsh.client.external`.
(二) 被定义者`dsh.client.external`决定:** 为基础设施、运输或生成的组件预留(专用插件只能请求)`packages/api/`行; 请求`<specifier>`也涵盖`<specifier>/client`。 。 。 。
3. ** 沉默是指私人副本:** 非基线第三方图书馆可私下捆绑;`import type`创建模块请求 。
4. ** 补充表:** 请求解决动态行编号、壳静态键或列于`provides`一、导 言`immediately`捆绑的注册。`provides`仅限于`ui-react`——特性插 一切不提供模块代号,没有会有`dsh.client.provide`显示区域。
5. ** 双侧验证:** 预置的建筑物拒绝未申报的工作空间价值进口;[`verify-client-packages`](../../scripts/verify-client-packages.ts)拒绝不正确/重复的请求, 缺少供应商,同步周期, 以及配置错误的平台模块; shell 拒绝`react`/`react-dom`进口[`reject-react.ts`](../../apps/web/reject-react.ts)) (中文(简体) ).
6. **包装-当地块:**来源`import()`在注册中需要同步的圆块`deps`(预加在一起;输入必需块合并到条目中). 块不能导入软件包条目,而且`deps`从不交叉包。
7. **`provides`预设选项:**`clientBundle(dir, libEntry, { provides: { '<id>': 'src/client/<file>.ts' } })`输出每块`immediately: true`仅包件( E)`ui-react`这是唯一的用户 毫无疑问,

<a id="手瑰书写-包装-根'></a>
手写包根

`ui-slots`, `ui-primitives`,以及`ui-dockkit`已经`immediately: true`带有手写主机条目的动态插件包`src/index.js`(空着)`apply`,无`src/index.ts`和 根 键`types`重用`lib/types/client/index.d.ts`用于外部消费者兼容性。

- ** ؟ 始终通过`/client`存储器编码:**[`verify-client-packages`](../../scripts/verify-client-packages.ts)拒绝光源软件包的导入和增强,因为内还原根分辨率击中主机`src/index.js`。 冗长的。

* 模块图位于cordis DI之下

Cordis 服务`inject`(运行时的纤维等待,可替换的对象,允许循环)和模块图`external`(同步实现)`require`,如果不满意,则立即扔出单个模块身份,循环被拒绝)是不同的层,与信息分开`dsh.client.inject`. `loader.internal = modules`在Cordis激活上面的纤维之前,在地形学上建立模块。`packages/client/web`是非Loader外壳,种子柯蒂斯,佐德,以及`client/store`不导入反应。

□ 对话节点纪律

跟着[Conversation](../../docs/subsystems/conversation.md)联合国[Conversation and Session rules](../../docs/defensive-patterns/conversation-and-session.md)登记`ConversationNodeDefinition`键入`conversation.chat.node`每个 Chat 业务特性的渲染器( 从未添加功能开关到`Session`, `SessionManager`,`match(event)`只有当前`SessionEventLike`,多输入语境共享一个稳定的业务代号`seq`, 包装行是只更新( 既执行 scalar , 也执行 )`chunkrow/*`后通过`buildLocationData()`) (中文).

□ 目录制度(插件包)

一个UI相互补充的特性 = 一个插件包( )`src/client/`浏览器半协助发展中国家)颜值. 多域包隔离协助发展中国家(颜料)`contract/`共享 API, 非交叉导入域文件夹, 单跨域`apply.ts`; 由`scripts/verify-client-domain-graph.ts`) (中文(简体) ). 通过`slots.register` / `slots.registerFactory`内 容`apply`,从模块级副作用。

□ 造型和本地化

跟着[docs/web-styling.md](../../docs/web-styling.md)(由一个分摊的`--dsw-*`符号在`ui-theme/src/styles/`,CSS模块+`clsx`,没有字面颜色/组件库/Tailwind,英语代码注释),[dsh-client-ui-ux](../../.agents/skills/dsh-client-ui-ux/SKILL.md),以及[dsh-responsive-ui](../../.agents/skills/dsh-responsive-ui/SKILL.md)。菜单(包括自定义列表框,但列表容器除外)使用`Menu`或`MenuSurface`保持共同的透明度和模糊不清[component rules](../../docs/web-styling.md#component-rules)A. 服 规

UI 副本跟随根[locale-owned copy rule](../../AGENTS.md#conventions) (`verify-client-ui-i18n`: Cordis-free原始人需要完整的标签道具,并拥有不倒置副本,用户/模型/线条数据保持逐字记录,内部匹配使用歧视者或稳定的ids而不是本地化文本.

□ 搜索和过滤

用户在一个列表上的搜索查询遵循一条规则,因此 我还是会在每个列表中找到相同的项目. 与上面的内部匹配不同,用户查询匹配读取本地化文本:

- 显示当前语言的向它们提供;匹配 consistenting covers of every languages。 A级`LocalizedText`包含其所有语言;文本通过`t()`仅携带活动 。
- 匹配覆盖一行显示的文本或用户可以复制:姓名、标题、标签、描述和ID。 默认亮度跨越多个来源的菜单,例如`/`菜单中,仅匹配名称和标签,因此一个组中的描述无法将 Enter 从另一个组中匹配的名称中切入。
- 名称、标题、标签和可读的ID匹配为子字符串或模糊的子序列,从一个词开始,所以`cpt`发现`compact`。描述、提示、路径和UUID等不透明标识只匹配毗连的子字符串。 匹配忽略了大小写,宽度,和二极论,每个空间分隔的术语必须匹配.
- 结果将名称排在前缀,然后是名称下字符串,然后是模糊的名称,然后是文本下字符串;等价匹配保持列表本身的顺序.
- 面部选择,如状态、类别或标签过滤器,保持准确凹痕。

该规则涵盖内存踊跃过滤的列表,包括提供客户端列表的主机搜索,例如:`@`会议候选人;[`TextSearchIndex`](../util/text-search/README.md)执行两者。 由自己的索引支持的搜索搜索会保持匹配器:会话内容搜索会比会话文本运行字面的 SQLite 完整文本术语,插件市场在主机上排行其页面索引. 侧边栏的标题"Workspace"(工作空间)和id配对遵循了这个规则;只有其内容结果使用全文配对器.

□ 测试和本地检查阶梯

跟着[docs/testing.md](../../docs/testing.md)的进展情况`// @vitest-environment jsdom`用现实的道具或驱动的固定运行时间渲染的破碎物,并申明用户可见的行为(不是类名、钩子内部或计数);无法到达的防御武器需要`/* v8 ignore -- <reason> */`。运行覆盖您变化的最窄的鼠标:步伐

1. ** 每一图形用户界面代码更改:**`pnpm run test:gui`(快速内环;无浏览器/服务器).
2. ** 影响组装浏览器或可见的UI/对话输出的变化:** 也运行`DSH_SNAPSHOT=replay pnpm run test:web` (`refresh`只有在确认有意产出变化之后;`record`),用键重录。
3. ** 在公关前:** 选择使用[dsh-pre-push-checks](../../.agents/skills/dsh-pre-push-checks/SKILL.md)。 。 。

若为`test:gui`是红色的,在未触动的代码上,既不静静地修复,也不忽略它——在你的交接中报告。

□ 新建插件包清单

参考实例:`ui-workspace`(完成),`ui-sidebar` / `ui-user-questions`(最小数). 在写入可重用控件之前, 请检查[ui-primitives catalog](ui-primitives/README.md#component-catalog)。本地 UI 更改可免除每个根的代理注释[AGENTS.md](../../AGENTS.md#conventions);只为耐久的交叉包装或建筑决定撰写代理说明。

1. ** 包架:**`package.json` (`@deepseek-ai/dsh-client-<name>`,出口`.`/`./client`/`./src/*`/`./package.json`选项`./assets/*`, `dsh.client`, `files`), `tsconfig.json`(电话分机)`tsconfig.base.client.json`), `tsdown.config.ts` (`clientBundle(import.meta.dirname, ['lib/types/index.js'])`), `src/index.ts`(空节点半)`apply`), `src/css-modules.d.ts`如果使用 CSS 模块,以及`README.md`。 。 。
2. ** 需要三种登记:**`tsconfig.client.json` `references`条目;`dsh.client`排成一行`packages/bundle/web-app/cordis.patch.yml`; 依赖性在`packages/bundle/web-app/package.json`.
3. **`dsh.client`显示:**瑶`platform: 'web'`经常预算`./client`需要出口;`immediately: true`仅供第一阶段的基础设施使用;`inject`边缘仅仅是信息( 激活命令是 Cordis 我可不是 Cordis 服务)`inject`; 非基线`external`动态供应商([shared modules](#shared-modules-and-the-module-graph)) ) (中文(简体) ).
4. ** 交叉包 槽:** 使用`ctx.slots.inject(name, () => ctx.slots.register(...))`(返回一个生成器,每一次登记原子多重登记回滚);`slots.register`进入未申报的槽。
5. ** 探查前行车`dsh web`: ** 运行`pnpm --filter <pkg> bundle`- 登记处服务`lib/client.js`而不是来源
6. ** 核实申报:** 检查每一边与[dependency declaration](#dependency-declaration)和[shared modules](#shared-modules-and-the-module-graph).
