# AGENTS.md — 文档标准

本文件规定文档怎么组织、Markdown 怎么分层、正文怎么写，以及 `verify-doc-budgets` 允许的字数上限。文档放在哪里、怎样校验，按 [dsh-doc-writing](../.agents/skills/dsh-doc-writing/SKILL.md) 执行；必须写清哪些内容、怎样做编辑判断，按 [dsh-prose-standard](../.agents/skills/dsh-prose-standard/SKILL.md) 执行。当初为什么这样分层，见 [已归档的 doc-tiers Agent Note](../.agents/notes/archived/process/2026-07-04-doc-tiers-and-budgets.md)。

## 文档结构

这些规则适用于给人阅读的文档；[Agent Notes](../.agents/notes/README.md) 不受这些规则约束。[postmortem](postmortem/README.md) 只记录某一次事故。按时间排列是为了留下证据，不是为了按步骤教学。一篇文档写什么，由它的主题和它在目录中的位置决定：把自己的主题写到合适的深度；对直接下级文档，只说明用途、职责和高层行为；更细的内容链接到负责那一层的文档。文档类型不会扩大这个范围。参考文档可以把自身主题写全，但不要越界去写别的主题。测试机制、fixture 和 harness 写在最底层、真正负责它们的文档里；上层文档链接过去即可。

范围内的每篇文档都要归为教程或参考。教程按顺序带读者完成一个结果，每一步只引入当时需要的内容。参考文档划定查阅范围，说明当前行为，不按教学顺序展开。教程内容和参考内容如果都比较长，就分开写；如果其中一部分很短，给那一部分加上标明。

写教程之前，先自己判断读者已有的知识和每个概念属于入门、中级还是高级。先讲前置概念，再讲依赖它们的概念，难度逐步增加；当前用不到的高级内容，放到后面的教程或参考里。

按这个顺序写：先确定文档在目录中的位置；再确定允许写到多细；然后选择写成教程还是参考；如果是教程，按前置关系和难度排列概念；把属于下级文档的细节移走；原先那些更底层的解释，改成指向负责文档的链接。

## 文档分层：每个事实只写在一个地方

每个事实只放在负责它的那一层；其他地方用链接指过去。

| 层级 | 职责 | 不应放在这里的内容 |
|---|---|---|
| 根目录 `AGENTS.md` | 常驻规则：agent 每次会话都需要看到的规则，每条一到三行，并链接到详细说明所在的文档 | 故事、完整示例、只在特定情况下才用的步骤，以及把已链接文档里的内容再抄一遍 |
| 子树 `AGENTS.md`（`packages/`、`docs/`、`.agents/notes/`） | 只适用于该子树的规则 | 根文件已经写明的全仓库规则 |
| [architecture.md](architecture.md) | 按阅读顺序排列的地图：组合方式、核心包、loop、seam、扩展点；改动 `packages/` 之前先读 | 类型定义（→ subsystems）、单个包的细节（→ 包 README）、决策理由（→ Agent Notes）、实现进度标注 |
| [subsystems/](subsystems/README.md) | 每个子系统一页参考：类型定义、语义，以及生成的 Cordis API | 行为说明（→ architecture.md） |
| [Agent Notes](../.agents/notes/README.md) | 仍有效的决策记录：为什么这样做、放弃了什么、需要怎样验证；`implemented/` 中的笔记用现在时描述已经交付的事实 | 决策交付之后仍保留的迁移计划、验收任务清单、fixture 逐步说明，以及“应该……”这类规格说明书口吻；已归档笔记是冻结的历史，不能当作当前依据 |
| [defensive-patterns/](defensive-patterns/README.md) | 本仓库在评审中执行的规则，按产物分开：一页通用缺陷类别，加上各领域页面 | 类型定义和语义（→ subsystems）、决策理由（→ Agent Notes）、写代码的设计规则（→ core-guidelines/） |
| [core-guidelines/](core-guidelines/README.md) | 写代码时使用的编号设计规则，每个领域一个文件（general、frontend、backend、data exchange、prompt），格式由其中的规则 G.1 定义 | 业务领域规则（→ 包 README、subsystems/、Agent Notes）；针对某类产物的缺陷检查（→ defensive-patterns/） |
| [postmortem/](postmortem/README.md) | 事故经过——只有这一层可以写事故叙事 | — |
| [Persistence history](persistence-changes/README.md) 和 [format references](persistence-changes/historical-formats/README.md) | 类型变更确认、版本比较，以及完整的历史格式 schema | 只改行为的变更；当前运行时约定 |
| [cookbook/](cookbook/adding-a-package.md) | 带编号验证步骤的逐步操作说明 | 设计理由（→ 每份指南所链接的 Agent Note） |
| [user/](user/index.md) | 由文档网站发布、面向产品用户的指南 | 生成的参考表、贡献者流程、决策历史 |
| 包 README | 单个包的约定：配置、语义、限制、扩展点，以及 [Model Experience](cookbook/adding-a-package.md#4-write-the-package-readme) | 把 JSDoc 再抄一遍、把生成目录再抄一遍（事件表、工具表）、其他包的事项 |
| [development.md](development.md) | 贡献者如何准备环境、日常怎么工作，以及 CI 摘要；按 [i18n contract](i18n/README.md) 与中文文档成对维护 | 运行时或版本方面的理由（→ Agent Notes）、会和 `package.json` 脚本对不上的逐项检查清单 |
| 生成参考：[subsystems/](subsystems/README.md) 中每页的 `cordis-surface` 区域、[Cordis core API + inherited tier](cordis-api/context.md)、[tool-catalog](tool-catalog.md)、[config-catalog](config-catalog.md)、[persistence-catalog](persistence-catalog.md)、[cli-help](cli-help.md) | 从源码重新生成的完整英文原文，并检查是否仍与源码一致；经过审阅的中文对照文件按 [pairing workflow](i18n/README.md#scope-and-exclusions) 维护 | 手工修改生成的英文原文或生成区域；中文对照文件只通过配对流程更新 |
| Skills（`.agents/skills/`） | 可重复使用的工作流程，以及专门的决策标准 | 产品和运行时约定（→ docs 或源码） |

放置规则：缺陷写入 postmortem；理由写入 Agent Notes；操作步骤写入 cookbook；类型定义写入 subsystems；包的约定写入 README；常驻规则写入根目录 `AGENTS.md`，并附上理由链接；针对某类产物的评审规则写入 `defensive-patterns/`；写代码的设计规则写入 `core-guidelines/`。

## 写作规则

- **写当前状态。** 历史留在提交、PR、Agent Notes、postmortem，或范围明确的持久化记录里。其他说明文字只写现在仍然有效的机制，不写变更过程，也不写它在改动堆栈中的位置。一般性的 Session 格式说明链接到 [version/status authority](session-format-status.md)；只有版本专属的约定、示例或证据才保留编号。
- **按 Agent Note 的创建标准决定是否新建。** 机械修改或局部修改不必新建，包括局部 UI 改动；已有的相关笔记要保持准确（[scope](../.agents/notes/README.md#when-to-write-one)）。
- **每个段落只占一个物理行**（`verify-md-wrap`）：用编辑器的软换行。代码块、表格和列表保持原有格式；代码注释不要超过 linter 的列宽限制。
- **围栏中的 `ts` 代码块必须能编译**（`doc-typecheck`）。粘贴进来的类型声明及其原始 JSDoc 使用 ` ```ts type-equiv `；去掉函数体的公开类声明使用 ` ```ts public-api `。两种都要登记到清单中，以免和源码不一致（[mechanics](development.md#documenting-types-verbatim-ts-type-equiv)）。
- **改动已写入文档的类型时，负责该类型的 [subsystems page](subsystems/README.md) 要在同一次变更中更新。** `verify-type-equiv` 能发现粘贴内容已经过时，但不能发现从未写入文档的新类型；类型写在声明它的那个包组页面上（[page scoping](../scripts/verify-subsystem-pages.ts)）。
- **中英文要一起更新。** 按 [Terminology-guided](i18n/terminology.md) 由当前处理文档的 agent 一次完成：调整术语首次出现时的括注，未改动的文字保持原样，然后重新记录配对。`dsh-translate-docs` 仍只在用户明确调用时运行（[contract](i18n/README.md)）。
- **注释和 JSDoc 写完整约定，不要写成推理过程。** 保留行为、失败、时序、归属、要求强度、例外、后果，以及不容易看出来的背景；删掉过程叙述、测试步骤说明、评审分析和对代码的复述。本地只保留约定本身，理由用链接指向出处。细节按 [dsh-prose-standard](../.agents/skills/dsh-prose-standard/SKILL.md) 执行。
- 直接写：写明谁做了什么、事实是什么（[reference](../.agents/skills/dsh-prose-standard/SKILL.md)）。`seam` 只用于已经定义的那种能力。写出具体的检查、类型、API、操作或行为，不要用比喻性的 “gate”、“vocabulary” 或 “surface”。

## 字数预算

[scripts/doc-budgets.manifest.json](../scripts/doc-budgets.manifest.json) 是常驻文档目标和上限的唯一记录位置（`{ "target", "ceiling" }`）。`pnpm run verify-doc-budgets` 会拒绝超过上限、缺失、无效或没有预算的 `AGENTS.md` 文件。

检查失败时：

1. **移走**本应写在其他层级的内容；如有需要，留一行链接。
2. **压缩**应该留在这里、但可以写得更短的内容。
3. 只有这些文字确实需要篇幅时，才**提高**上限；在 PR 中说明为什么要改清单。上限设得太低，是预算本身的问题。

上限用来防止文档失控膨胀，不是要求把文档压到最短。字数不超过目标时，至少留出 5% 余量；超过目标时，先不要改上限，直到移走或压缩内容后重新回到目标以内。只有文档仍有余量时，才降低上限。其他常驻文档（例如子系统页面和 cookbook）不在这项检查范围内；它们的篇幅由评审把关。

## 劣质内容检查清单

任何文档都要检查下面这些问题；[dsh-doc-writing](../.agents/skills/dsh-doc-writing/SKILL.md) 会按这份清单做审计：

- 规则重复：搜索一个有区分度的短语；只在一个地方保留完整规则，其余地方改为链接。
- 历史写进了不允许写历史的层级：改成陈述当前事实，并链接到保存这段历史的文档。
- 正文或图里标注实现进度（“implemented!”、“future: …”）。进度会过时；仓库目录和包清单已经能说明这些信息。
- 源码或生成器才是准确来源时，仍手工抄写目录、JSDoc，或测试、包和状态清单。
- 把推理过程写进正文：逐步叙述实现、证明显而易见的分支、逐步说明测试，或记录已被否定的局部方案。保留最终约定或仍然有效的理由；删掉得出结论的过程。
- 在并列的方法旁边重复同一条理由，而不是在负责该能力或辅助函数的地方写一次。
- 一段里塞进好几条规则，并夹杂括号补充。拆开这段，或把细节移到负责它的文档。
- 强调用得太多：到处加粗、全大写，或反复写 “critically”，结果没有哪一句显得重要。只强调会改变行为的那一句。
- `implemented/` 的 Agent Notes 仍用规格说明书口吻：“应该”、迁移计划、验收清单。已经实现的 Agent Note 应描述现状，见 [implemented-note instructions](../.agents/notes/implemented/AGENTS.md)。

## 仓库引用

引用当前文件时，使用不带行号的相对 Markdown 链接；引用历史时，使用 tag 或 PR 编号。`verify-md-links` 检查本地链接目标，并拒绝带行号的引用。[Reference validation](../scripts/verify-repository-references.ts) 拒绝维护中的文件里含十六进制字母的提交 id，以及不允许的组织 URL；纯十进制内容会被忽略，以免和普通数字撞在一起。
