# AGENTS.md — 文档网站适配器

遵循 [根说明](../AGENTS.md)、[文档标准](../docs/AGENTS.md) 与 [文档工作流](../.agents/skills/dsh-doc-writing/SKILL.md)。

## 不要把文档内容放进这棵树

`website/` 只负责 VitePress 配置、呈现资源与发布 manifest（元数据清单）。本文件是该子树中唯一维护的 Markdown 文件。

把规范正文与生成目录保留在负责它们的 `docs/` 层级，再通过 [docs.ts](docs.ts) 暴露选定页面。绝不要新增语言区域、路由、API 或复制出来的文档树，例如 `website/zh-CN/`、`website/en/` 或 `website/api/`。

投影器把可丢弃的 Markdown 写入被忽略的 `website/.generated/` 目录。绝不要编辑或提交 `.generated/`、`.cache/` 或 `.dist/`。

生产构建会在 VitePress 解析站点配置之后、写入文件之前，删除已配置的输出目录。它们会拒绝词法路径或最近已存在父目录逃出真实站点根的输出，并对链接形态的输出执行取消链接，而不是遍历其目标。随后的原始 Markdown 发出，会把该次构建产出的文件视为已占用，并且从不覆盖它们。

构建还会把每条路由的原始 Markdown 对照文件（每条 index 路由带一个父级别名）以及根 `llms.txt` 索引写入 `.dist/`，因此页面 URL 去掉任何尾部斜杠后再加上 `.md`，就会以纯 Markdown 提供该页。二者都在构建时从发布 manifest 派生；它们都绝不是这棵树中的文件。

更改该子树后运行 `pnpm docs:check`；检查会拒绝 `website/` 下额外的、未被忽略的 Markdown。

内容页的 Markdown 动作使用投影器的 `rawMarkdownPath` 与站点 base，包括完整的 `index.md` 路由。复制请求携带 `?dsh-raw=1`；开发脚本导入仍属于 Vite。把剪贴板工作限制在其发起手势与页面生命周期之内；[Markdown 动作参考](.vitepress/theme/page-markdown-actions.ts) 负责浏览器限制与验证。

默认主题扩展在 Mermaid 图与独立内容图片之间，共享一个全屏模态框以及平移／缩放控制器。把增强与 Markdown 投影分开，并保留源元素。图片必须已加载、具有非空 alt 文本，并独占其所在段落；带链接、内联、装饰性以及 `data-no-zoom` 的图片保持其现有交互。图片视图通过 100% 控件暴露固有尺寸。路由、语言、主题与源替换变更会关闭当前视图；主题 dispose（资源释放）会释放每一个观察者、监听器与滚动锁。[查看器参考](.vitepress/theme/mermaid-viewer.ts) 说明 SVG 隔离与验证。

原生代码组把其单选控件放在各自独立的表单中，因此复制的搜索摘录无法清除页面已选平台。搜索摘录与 MPA 构建会显示每一个命令块，因为无法切换标签；[代码组适配器](.vitepress/code-groups.ts) 及其 [聚焦测试](tests/code-groups.spec.ts) 负责该行为。

至少有十行数据的长表格会获得独立的文本过滤器与随页面滚动的表头。过滤匹配可见单元格文本，忽略大小写与查询两侧空白，并保留原始行与链接；清空后恢复其顺序与可见性。较小的表格保持不变。把过滤保留在 [主题适配器](.vitepress/theme/table-filter.ts) 中，保留原生横向滚动，并让原始 Markdown 保持完整。初始 hash 导航须计入水合期间插入的控件。[聚焦测试](tests/table-filter.spec.ts) 覆盖控件与生命周期；在生产浏览器构建中验证表头对齐与冷打开的锚点链接。
