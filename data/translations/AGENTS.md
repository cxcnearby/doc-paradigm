# AGENTS.md

DeepSeek Harness 是一个全插件的 Cordis agent harness。改动 `packages/` 之前先阅读 [docs/architecture.md](docs/architecture.md)；文档工作遵循 [docs/AGENTS.md](docs/AGENTS.md)。

## 编码标准

**写代码时阅读并遵循 [DSH Core Guidelines](docs/core-guidelines/README.md)。**

在改动包表面、远程服务、客户端组件或状态、对话或 Session 行为，以及生命周期、并发、子进程和拆除代码之前，先阅读 [docs/defensive-patterns/README.md](docs/defensive-patterns/README.md)。

## 预稳定 API 与已发布的 Session 数据

公开 API 仍是预稳定的；更新每一个消费者。遵循 [version/status](docs/session-format-status.md) 和 [type acknowledgements](docs/cookbook/reviewing-persistence-type-changes.md)。[Adjacent migration](.agents/notes/implemented/architecture/2026-08-31-released-session-format-migrations.md) 可以增加一个以版本命名的后继，但绝不能移动、覆盖或删除已提交的世代；前代既不意味着回退，也不意味着降级支持。SQLite 使用单调递增的 `SCHEMA_VERSION`。

每一项外部可感知的破坏性变更，都立即记录到 [upgrade guide](.agents/skills/dsh-create-upgrade-guide/SKILL.md)。

**应用启动。** 只有 `dsh` profile 能启动受支持的 Node 应用；禁止使用包 bin、演示入口和公开 SDK argv 逃逸（[rule](docs/architecture.md#application-launch)）。

## 仓库布局

```
vendor/      Vendored Cordis (vendor/README.md)
packages/    @deepseek-ai/dsh-<pkg> workspaces at packages/<group>/<pkg>/ (authoritative group map: packages/README.md)
apps/        Shipped CLI, Web frontend, and Electron Desktop apps
python/      Python SDK/runtime (python/README.md)
native/      @deepseek-ai/node-addon-system source (native/README.md)
benchmarks/  Performance gates (benchmarks/AGENTS.md)
.agents/     Agent workflows and notes (.agents/notes/README.md)
docs/        Documentation (docs/AGENTS.md)
scripts/     Gates and generators (scripts/AGENTS.md)
website/     VitePress documentation projection (website/AGENTS.md)
```

权威的包组地图以及发布/实验分类见 [packages/README.md](packages/README.md)。

## 命令

```sh
pnpm install            # install workspace deps (Node floor: package.json, docs/development.md)
pnpm run test           # unit tests (coverage gate: pnpm run test:coverage)
pnpm run test:snapshot  # keyless recorded-session replay; filter: -t <name>
pnpm run typecheck && pnpm run lint && pnpm run duplication
pnpm run build          # build:artifacts + build:check concurrently (or run separately)
pnpm run hygiene        # publint + workspace/package/dependency + NodeNext consumer checks
pnpm run test:docs      # quick doc gates (full doc + website build: pnpm run doc-sync)
pnpm run dev:web | dev:desktop  # build:artifacts then launch (start:* skips build; make web|dev-web|desktop|dev-desktop|build)
pnpm dsh --profile headless "task"  # run from source (needs DEEPSEEK_API_KEY)
```

完整的脚本和测试层级清单在 [`package.json`](package.json)、[development.md](docs/development.md) 和 [testing.md](docs/testing.md)。只有在诊断已知的 Windows 失败时才运行 `pnpm run check:windows-wine`（需要 wine；这项信号由 CI 负责）。

### 主机沙箱失败

如果必需的 `gh`、`pnpm`、构建、测试或生成命令因为沙箱阻止凭据、网络、IPC、监视或嵌套 `sandbox-exec` 而失败，就在不改命令的前提下，用最窄的主机提权重试。必须有沙箱证据；绝不要绕过测试失败或产品沙箱。

### 在本地运行相关检查

推送前遵循 [dsh-pre-push-checks](.agents/skills/dsh-pre-push-checks/SKILL.md)；只报告实际运行过的命令。`gh stack sync` 之后立即验证；检查通过前不要合并。

- 让证据匹配改动表面：聚焦的行为测试、模型/用户输出快照、文档用 `doc-sync`、已发布路径用构建后的冒烟测试、提供方用真实 API 端到端测试。
- 绝不要默认跑完整套件，也不要为了提交或推送重复已经通过的检查。穷尽覆盖和平台矩阵由 CI 负责；只有在明确要求、诊断 CI，或改动确实覆盖整个仓库时，才在本地完整预演。
- CI 覆盖率门禁是 `test:coverage`，不是 `test`（[why](docs/testing.md)）。
- 开发时使用 `build:artifacts`；宣称完成前，在最近一次 `build:artifacts` 之后运行 `build:check`，或运行 `build`（[layout](docs/development.md#typescript-project-layout)）。
- **Web 浏览器自动化和 GIF 录制：** 用 `pnpm dsh web --patch apps/web/tests/pin-browse-picker.overlay.yml` 启动，以使用 [in-page directory picker](apps/web/tests/pin-browse-picker.overlay.yml)；只有在明确测试原生选择器行为时才省略这项覆盖。

## 密钥 / .env

Windows 打包/签名：[required reading](apps/desktop/windows-signing/README.md)。

绝不要提交凭据。真实 API 测试和演示从环境或根目录 `.env` 读取 `DEEPSEEK_API_KEY` 以及可选的 `DEEPSEEK_BASE_URL`（[key policy](docs/testing.md)）。在 `cordis.yml` 中使用 `!!js`（绝不要用 `!js`），见 [loader configuration](docs/cordis-primer.md#loader-configuration)。

## 约定

- 包名使用 `@deepseek-ai/dsh-<name>`；vendor 经过 [rescoped](docs/rescope.md) 并发布。Harness 包在 `peerDependencies`/`devDependencies` 中声明 `@deepseek-ai/cordis`。工作区依赖段对 DSH 使用 `workspace:*`，对 vendor/native 使用 `workspace:~`（[rules](.agents/notes/implemented/process/2026-08-10-npm-release-sequences.md)）。
- 全部使用 ESM（`"type": "module"`）。跨包使用包名，本地相对导入使用 `.ts`。配置子进程在普通 Node 下运行构建后的 `lib/`；源码回归使用其声明的启动器（[testing policy](docs/testing.md#test-subprocess-launch-modes)）。`dsh` CLI 的源码启动通过 tsx 的仅 ESM hook（`node --import tsx/esm`）；它到达的模块必须保持 ESM（不能有仅 CJS 的导出）。Raw/Web `cordis.yml` 中的裸插件必须出现在其解析清单的 `dependencies` 中；`verify-cordis-config` 强制这一点。
- **注册是 effect**：每一项贡献都经过 `ctx.effect()` / `ctx.on()`；注册表的 `register()` 直接或通过其文档中的注册句柄返回 disposer。
- **类型化事件使用 declaration merging** 以及可合并扩展的 map。事件 JSDoc 需要 `@mode` 和载荷 `@param`。公开服务方法要记录参数和非 void 返回值。除非信封带有 `ignorable: true`，`SessionEventMap` 成员在读取时都是必需的。只有当现有判别字段无法防止不安全解释时，才提升 `SESSION_FORMAT_VERSION`；同版本变更要求读取方行为安全（[review](.agents/notes/implemented/process/2026-10-08-session-reader-compatibility-review.md)）。
- **按判别标签分支。** 封闭联合以 `assertNever` 结束；可合并扩展的联合落入有文档的 default。
- **Waterfall 监听器必须调用 `next()`** 以继续委托（[cordis-primer.md](docs/cordis-primer.md#cordis-waterfall-semantics)）。
- **模型可见 ⟺ 已记录**：任何进入模型请求的内容都必须能从 session log 重建；新的模型可见输入需要一个 session event。
- **Session projections：** 创建、扩展或评审 projection，或把 fold helper 迁移为 projection 时，遵循 [dsh-session-projection](.agents/skills/dsh-session-projection/SKILL.md)。
- **用插件，而不是改 loop**：新行为挂到已文档化的扩展点；改动 `agent-loop` 必须更新 docs/architecture.md。
- **设计完整的 capability seam**；只有角色独立演化时才拆分（[glossary](docs/glossary.md#capability-seam)）。
- **在确实能删除自有代码和测试时，优先使用维护中的依赖，而不是手写**（[policy](.agents/notes/implemented/process/2026-07-26-dependencies-over-hand-rolling.md)）。
- **包边界上显式优于隐式**：默认值是所属实现中显式的 `resolve(request): Spec` 步骤，绝不是藏在 `run()` 里的 `?? default`（`dsh-shell` 的 request/spec 拆分是模板）。
- **插件中不要写死可调参数**：随部署变化的选择是可校验的 `Config` 字段，可从 cordis.yml 更改；`DEFAULT_*` 常量或测试 hook 不算可配置。协议常量、外部规范和安全不变式保持固定。
- **配置错误要大声失败**：能自洽判断时在加载时失败，否则在最早可解析的点失败；绝不要静默跳过缺失的引用。已发布版本接受过的值，先按其效果分类（[G.9](docs/core-guidelines/general.md#g9)）。
- **跨边界的不透明 id 使用 branded 类型**（来自 `dsh-brand` 的 `Branded<B>`），绝不用裸 `string`。
- **在类型化的同进程边界信任 TypeScript。** 不要仅为静态接口已经要求的值增加运行时校验、回退行为或敌意输入测试；在 parser/config、队列、模型/工具 JSON、持久化/文件、worker、进程和线路边界做校验。
- **不要新增到 `unknown` 的断言**（`as unknown` 或 `<unknown>`）。保持或减少精确的遗留基线；替换时使用类型化值或校验（[checker](scripts/verify-no-unknown-casts.ts)）。
- **源码平面与产物平面绝不混用。** 静态门禁和测试通过 tsconfig `paths` 把工作区导入解析到 `src`，并在干净树上通过；消费构建后 `lib/` 的门禁要声明该依赖（[layout](docs/development.md#typescript-project-layout)）。
- **保持编译面显式。** 同时有 Host 和 Client 程序的包要暴露面向各自编译面的 leaf config，以及仅用于 solution 的 root；仓库级程序从某个 face config 起步，绝不从 root solution 起步（[layout](docs/development.md#typescript-project-layout)）。
- **错误处理：** 使用类型化、结构化的失败，以及本地化、可行动的报告。带代码的错误和预期的工具失败使用 `HarnessError`。定义处理归属、遏制和失败保证；停止依赖工作，并可见地报告不可信状态或未知结果。遵循 [dsh-error-handling](.agents/skills/dsh-error-handling/SKILL.md)。
- **空的 `catch` 要写出错误名称和原因**；其 `try` 只保留一条语句（[checker](scripts/verify-empty-catch.ts)）。
- **注释保持局部。** 不要复述代码、扩展无关注释，或在没有局部需要时解释远处行为（[rationale](.agents/skills/dsh-prose-standard/SKILL.md)）。
- **禁止 `prove` + `nance`**（[checker](scripts/verify-concrete-terms.ts)）。
- **平行值优先保持对称**；无法解释的不对称通常表示漏掉了提取。
- **测试描述行为，而不是正确性。** 行为过时就连同测试一起改；在 PR 中解释原因。
- **只为持久的决策理由创建 Agent Note；** 机械或局部编辑豁免，包括局部 UI 改动（[scope](.agents/notes/README.md#when-to-write-one)）。归档笔记已冻结：绝不要编辑，也不要把它们当作现行权威（[archive policy](.agents/notes/README.md#archiving-and-deletion)）。
- **官方插件图标：** 官方和官方实验插件图标使用 [dsh-official-plugin-artwork](.agents/skills/dsh-official-plugin-artwork/SKILL.md)；新字形落地前取得设计师批准。
- **客户端 UI 文案由 locale 拥有。** 产品文本走类型化词典和 `t` 或本地化 primitive props；`verify-client-ui-i18n` 拒绝硬编码文案（[rules](packages/client/AGENTS.md#styling-and-localization)）。英文文案，包括插件标题，使用 sentence case（[rule](.agents/skills/dsh-prose-standard/SKILL.md#required-coverage-by-prose-location)）。
- **UI 改动：** 把 [dsh-client-ui-ux](.agents/skills/dsh-client-ui-ux/SKILL.md) 作为设计和评审入口；只按需加载其参考。
- **PR 预览要展示改动：** 当 PR 改变 Session 内容渲染，例如某种消息或很长的表格，而预览展示缺少这些内容时，把该内容加入 [its generator](packages/experimental/webworker-runtime/tests/vfs-example-fixture.ts) 和当前 fixture 文件。
- **测试政策** — [docs/testing.md](docs/testing.md)。每一项非平凡的模型或产品用户可见变更都更新无密钥 recorded-session snapshot；[snapshot ownership](snapshots/AGENTS.md) 把顶层树留给会话驱动用例，其他期望输出留在所有者本地。Fixture 在 macOS/Linux 上回放；修 fixture，不要修 normalizer。
- **预先设计每个工具的 UI 呈现。** Host presenter 保持纯函数；Web 卡片从原始事件和持久化结果元数据派生（[cookbook](docs/cookbook/adding-a-tool.md)）。
- **为 capability seam、生命周期路径和 transcript 输出规划单元、端到端和快照覆盖**；同一变更中补上缺失的 snapshot-harness 支持。
- **两个 SDK 都投影 loop。** agent-loop、session 生命周期和 `SessionEventMap` 的变更，要在同一 PR 更新 TypeScript 和 Python SDK 的期望输出；`pnpm run test` 两者都不覆盖（[surfaces](docs/testing.md#when-a-snapshot-test-is-required)）。
- **有意选择 PR 历史。** 拆分独立变更，并在传播前修复引入问题的 PR。用 `rerere.enabled` rebase 分支；只有 PR 作者明确要求时才 merge-forward，并保留进行中的检查点。改写使用 `--force-with-lease`，远端移动则中止，绝不使用裸 `--force`。
- **标签：** 一个 PR `kind/*`、所有实质 `area/*`，以及原生 Issue Type（[taxonomy](.agents/notes/implemented/process/2026-08-08-unified-github-label-taxonomy.md)）。
- **PR 描述：** 用 [dsh-pr-description](.agents/skills/dsh-pr-description/SKILL.md) 撰写和更新每一份描述。
- **公开内容：** 提交前应用 [dsh-public-content-check](.agents/skills/dsh-public-content-check/SKILL.md)。
- TODO 标记：按紧急程度使用 `FIXME`/`TODO`/`XXX`（[semantics](docs/development.md)）。
- 文件以恰好一个结尾换行结束；pre-commit 和 CI 用 `git diff --check` 做门禁。

## 类型安全与文档

全部在 `strict: true` 和 `noImplicitAny` 下编译；每一个留下的 `any` 都要解释为什么无法收窄。每个模块和导出都有简洁 JSDoc，说明其非显然约定；函数式导出包含 `@param`/`@returns`，由 `verify-export-jsdoc` 强制。由继承声明的成员、插件协议槽位和构造函数，把文档留在声明它们的 Service Definition、协议或类上。

注释和文档写完整约定和上下文，不要写成推理过程。使用直接、具体的词语。不要使用隐喻。写下 `contract`、`boundary` 或 `shape` 之前，先问是否有更准确的词能指出对象：写 `response fields`、`JSON validation` 或 `ESM exports`，而不是 `response shape`、`validation boundary` 或 `module shape`。把 `contract` 留给前置条件、后置条件、不变式、兼容性承诺，以及调用方、被调用方、实现方、提供方、生产方或消费方所依赖的其他义务。保留字面意义上的进程、线路、安全、事务或生命周期边界。不要叙述控制流或测试，不要保留评审历史，也不要复述代码。保留行为、失败、时序、归属和安全使用事实；链接到理由。决策时使用 [dsh-prose-standard](.agents/skills/dsh-prose-standard/SKILL.md)。把可机械检查的不变式接入会执行的顶层门禁，并证明每条改过的验收路径都会拒绝一个无效用例。使用狭窄、有理由的例外，而不是全局关闭规则。

文档伴随每一次代码变更：同时更新受影响的 README 和 JSDoc 约定。常规双语工作遵循 [docs/AGENTS.md](docs/AGENTS.md)；只有用户明确调用时才可运行 `dsh-translate-docs`。只写当前状态、每个段落只占一行、每个事实只写在一个地方，以及字数预算，都写在那里。

## 编辑这些指令

`CLAUDE.md` 在根目录和 `packages/` 是指向 `AGENTS.md` 的符号链接；编辑真实文件。每条规则保持自洽，同时链接到高层文档。在清晰度仍在时压缩；当所需内容需要更多空间时，提高 `verify-doc-budgets` 上限。

## Vendoring 政策

`vendor/` 包是固定版本的源码副本（清单和上游 SHA 在 [vendor/README.md](vendor/README.md)）。按其中的同步步骤更新；重新应用或退役已记录的本地修改；重新运行 `pnpm run test && pnpm run build`。
