# AGENTS.md — 文档标准

本文件定义文档结构、Markdown 层级、写作规则，以及 `verify-doc-budgets` 的上限。放置和校验使用 [dsh-doc-writing](../.agents/skills/dsh-doc-writing/SKILL.md)，必需覆盖和编辑判断使用 [dsh-prose-standard](../.agents/skills/dsh-prose-standard/SKILL.md)；[已归档的 doc-tiers Agent Note](../.agents/notes/archived/process/2026-07-04-doc-tiers-and-budgets.md) 记录历史理由。

## 文档结构

这些规则适用于面向人的文档；[Agent Notes](../.agents/notes/README.md) 不在其范围内。[postmortem](postmortem/README.md) 是按事故划定范围的参考；时间顺序记录证据，而不是教学顺序。文档的主题和树中位置决定其范围：以适当细节描述自身主题，对直接子项只说明目的、职责和高层行为；更低层细节链接到拥有该细节的后代文档。文档类型不会扩大这一范围。参考文档只能对其自身主题写全。测试机制、fixture 和 harness 属于最低的拥有层级；更高层文档链接到那里。

把每份范围内文档分类为教程或参考。教程沿一条有序路径达到一个结果，并且只引入每一步所需的内容。参考定义查阅范围和当前行为，不采用教学顺序。把篇幅较大的教程内容和参考内容分开；若其中一部分很短，就给该部分加标签。

写教程之前，先在内部把读者的起点知识和每个概念分为初级、中级或高级。先建立前置概念，再引入依赖它们的概念，逐步提高难度，并把不必要的高级材料移到后续教程或参考中。

按以下顺序写作：在树中定位文档；设定允许的细节程度；选择教程或参考；若是教程，按前置关系和难度排列概念；移走由后代拥有的细节；用指向拥有者的链接替换更低层的解释。

## 层级分类：一事一处

每个事实只有一个归属处：负责这件事的那一层；其他地方链接到那里。

| 层级 | 职责 | 不应放在这里的内容 |
|---|---|---|
| 根目录 `AGENTS.md` | 常驻指令：agent 在每次会话的上下文中都需要的规则，每条一到三行，并链接到其归属处 | 故事、完整示例、情境化步骤，以及从已链接归属处复述的任何内容 |
| 子树 `AGENTS.md`（`packages/`、`docs/`、`.agents/notes/`） | 仅适用于该子树的指令 | 根文件已经写明的全仓库规则 |
| [architecture.md](architecture.md) | 有序地图：组合、核心包、loop、seam、扩展点；改动 `packages/` 之前阅读 | 类型定义（→ subsystems）、单包细节（→ 包 README）、决策理由（→ Agent Notes）、实现状态标注 |
| [subsystems/](subsystems/README.md) | 每个子系统一页参考：类型定义、语义，以及生成的 Cordis API | 行为叙述（→ architecture.md） |
| [Agent Notes](../.agents/notes/README.md) | 现行决策记录：为什么、放弃了什么、以及必需的验证；`implemented/` 笔记用现在时描述已交付的现实 | 决策交付之后的迁移计划、验收任务清单、fixture 逐步说明，以及规格腔（“应该……”）；已归档笔记是冻结历史，绝不是现行权威 |
| [defensive-patterns/](defensive-patterns/README.md) | 本仓库在评审中执行的规则，按产物拆分：一页通用缺陷类别，加上各领域页面 | 类型定义和语义（→ subsystems）、决策理由（→ Agent Notes）、写代码的设计规则（→ core-guidelines/） |
| [core-guidelines/](core-guidelines/README.md) | 写代码的编号设计规则，每个领域一个文件（general、frontend、backend、data exchange、prompt），格式由其规则 G.1 定义 | 业务领域规则（→ 包 README、subsystems/、Agent Notes）；产物缺陷类别检查（→ defensive-patterns/） |
| [postmortem/](postmortem/README.md) | 事故故事——唯一允许战况叙述的层级 | — |
| [Persistence history](persistence-changes/README.md) 和 [format references](persistence-changes/historical-formats/README.md) | 类型变更确认、发布比较，以及完整的历史格式 schema | 仅行为变更；当前运行时约定 |
| [cookbook/](cookbook/adding-a-package.md) | 带编号验证步骤的逐步操作说明 | 设计理由（→ 每份指南所链接的 Agent Note） |
| [user/](user/index.md) | 由文档网站发布的面向产品的指南 | 生成的参考表、贡献者流程、决策历史 |
| 包 README | 单包约定：配置、语义、限制、扩展点，以及 [Model Experience](cookbook/adding-a-package.md#4-write-the-package-readme) | 复述 JSDoc、复述生成目录（事件/工具表）、其他包的事项 |
| [development.md](development.md) | 贡献者环境、日常流程，以及 CI 摘要；按 [i18n contract](i18n/README.md) 组成双语配对 | 运行时/版本理由（→ Agent Notes）、会与 `package.json` 脚本脱节的逐项检查清单 |
| 生成参考：[subsystems/](subsystems/README.md) 中每页的 `cordis-surface` 区域、[Cordis core API + inherited tier](cordis-api/context.md)、[tool-catalog](tool-catalog.md)、[config-catalog](config-catalog.md)、[persistence-catalog](persistence-catalog.md)、[cli-help](cli-help.md) | 从源码重新生成并做新鲜度门禁的完整英文源；经审阅的中文对侧文件遵循 [pairing workflow](i18n/README.md#scope-and-exclusions) | 对手写生成的英文源或区域做手工编辑；中文对侧文件只通过配对更新 |
| Skills（`.agents/skills/`） | 可复用流程和专门的决策标准 | 产品与运行时约定（→ docs 或源码） |

放置规则：缺陷 → postmortem；理由 → Agent Notes；流程 → cookbook；类型定义 → subsystems；包约定 → README；常驻指令 → 根目录 `AGENTS.md` 并附理由链接；针对特定产物的评审规则 → `defensive-patterns/`；写代码的设计规则 → `core-guidelines/`。

## 写作规则

- **记录当前状态。** 历史留在提交、PR、Agent Notes、postmortem 或有范围的持久化记录中。其他散文写现行机制，不写变更或栈位置。一般性的 Session 格式散文链接到 [version/status authority](session-format-status.md)；版本专属约定、示例或证据保留编号。
- **应用 Agent Note 的创建标准。** 机械或局部编辑豁免，包括局部 UI 改动；保持已有归属笔记准确（[scope](../.agents/notes/README.md#when-to-write-one)）。
- **每段一个物理行**（`verify-md-wrap`）：使用编辑器软换行。代码块、表格和列表结构保持原有格式；代码注释保持在 linter 的列宽限制内。
- **围栏 `ts` 块必须能编译**（`doc-typecheck`）；粘贴的类型声明及其原始 JSDoc 使用 ` ```ts type-equiv `，去掉函数体的公开类声明使用 ` ```ts public-api `；两者都要登记到清单中，以免漂移（[mechanics](development.md#documenting-types-verbatim-ts-type-equiv)）。
- **拥有该类型的 [subsystems page](subsystems/README.md) 要在重塑已文档化类型的同一变更中更新。** `verify-type-equiv` 能发现漂移的粘贴，但不能发现从未文档化的新类型；类型记录在其声明包组的页面上（[page scoping](../scripts/verify-subsystem-pages.ts)）。
- **配对一起更新**：按 [Terminology-guided](i18n/terminology.md) 由活跃 agent 单遍完成的工作，先调整首次出现的括注，保留未改动的散文，然后重新记录；`dsh-translate-docs` 仍由用户调用（[contract](i18n/README.md)）。
- **注释和 JSDoc 陈述完整约定，而不是推理过程记录。** 保留行为、失败、时序、归属、语气强度、例外、后果和非显然的定位信息；删除叙述、测试逐步说明、评审分析和代码复述。保留局部约定，并链接其理由。细节使用 [dsh-prose-standard](../.agents/skills/dsh-prose-standard/SKILL.md)。
- 直接书写：点名行动者和事实（[reference](../.agents/skills/dsh-prose-standard/SKILL.md)）。`seam` 只留给已定义的能力。写出确切的检查、类型、API、操作或行为，不要用隐喻性的 “gate”、“vocabulary” 或 “surface”。

## 词数预算

[scripts/doc-budgets.manifest.json](../scripts/doc-budgets.manifest.json) 是常驻文档目标和上限的唯一归属处（`{ "target", "ceiling" }`）；`pnpm run verify-doc-budgets` 拒绝超过上限、缺失、无效或未设预算的 `AGENTS.md` 文件。

门禁变红时：

1. **迁移**属于其他层级的内容；如有需要，留一行链接。
2. **压缩**属于这里但可以写得更短的内容。
3. 只有当这些文字确实需要空间时才**提高**上限；在 PR 中说明清单差异的理由。上限过低是预算缺陷。

上限是护栏，不是削减目标。处于或低于目标时，至少保留 5% 余量；高于目标时，冻结上限，直到迁移或压缩使文档回到目标以下。只有文档仍有空间时才降低上限。其他常驻文档（例如子系统页面和 cookbook）不会被这项检查发现；它们的篇幅由评审约束。

## 空话检查清单

在任何文档中查找这些问题；[dsh-doc-writing](../.agents/skills/dsh-doc-writing/SKILL.md) 把这份清单当作审计来执行：

- 重复规则：搜索一个有区分度的短语；只保留一个归属处，其余地方链接过去。
- 历史出现在不允许的层级：陈述当前事实，并链接到历史归属处。
- 散文或图中的实现状态标注（“implemented!”、“future: …”）。状态会过时；仓库布局和包清单承载这些信息。
- 在源码或生成器才是权威时，手工复述目录、JSDoc，或测试、包和状态清单。
- 推理过程记录：逐步实现叙述、对显然分支的证明、测试逐步说明，或被否决的局部替代方案。保留由此得到的约定或持久理由；删除推导路径。
- 在并列方法旁重复理由，而不是在拥有该能力或辅助函数的地方写一次。
- 段落墙：一段里塞进多条规则和括号旁白。拆开它，或把细节降到其归属处。
- 强调膨胀：到处加粗、全大写或写 “critically”，结果什么都不突出。强调只留给会改变行为的那一句。
- `implemented/` Agent Notes 中的规格腔：“应该”、迁移计划、验收清单。已实现的 Agent Note 描述现状，见 [implemented-note instructions](../.agents/notes/implemented/AGENTS.md)。

## 仓库引用

当前文件使用不带行号的相对 Markdown 链接；历史引用使用 tag 或 PR 编号。`verify-md-links` 检查本地目标并拒绝行号引用。[Reference validation](../scripts/verify-repository-references.ts) 拒绝维护文件中的含十六进制字母的提交 id 和不允许的组织 URL；纯十进制记号会被忽略，以避免数字碰撞。
