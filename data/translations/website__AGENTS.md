# AGENTS.md——文档网站适配器

跟着[root instructions](../AGENTS.md),则[documentation standard](../docs/AGENTS.md)各位,还有[documentation workflow](../.agents/skills/dsh-doc-writing/SKILL.md)的各项活动

□ 保留此树上的文档内容

`website/`仅拥有VitePress配置,演示文稿资产,以及出版清单. 此文件是此子树中唯一维护的Markdown文件 。

在自己的作品中保留教义和生成的目录`docs/`霄门,然后通过[docs.ts](docs.ts)。从不添加区域、路由、 API, 或复制文档树, 如`website/zh-CN/`, `website/en/`,或`website/api/`.

投影机将可支配的Markdown写入被忽略的`website/.generated/`目录。 永远不要编辑或承诺`.generated/`, `.cache/`或,或者说,`.dist/`师曰.

制作 这里是 VitePress 解析站点配置后, 在写文件前删除配置的输出目录 。 它们拒绝其词典路径或最近的母体逃离真实站点根的输出,并且不连接一个链接形状的输出而不是绕过它的目标. Raw-Markdown 排放再将构建时生成的文件视为占用,从不覆盖它们.

构建还释放每个路由的原始- Markdown 双(每个索引路由有一个父级别名)和一个根`llms.txt`索引输入`.dist/`因此,一个页面的 URL,减去任何线索的斜线,加`.md`把它当做平庸的马克当 两者都来源于构建时的发布表;在这断言树上也从来没有文件.

运行`pnpm docs:check`更改此子树后; 闸门拒绝在下方添加非褐色的Markdown`website/`。 。 。 。

使用投影器的 Markdown 动作`rawMarkdownPath`和场地基础,包括全部`index.md`路线。 复制抓取器携带`?dsh-raw=1`; 开发脚本导入仍然属于Vite. 将剪贴板工作保留在其启动手势和页寿命之内;[Markdown actions reference](.vitepress/theme/page-markdown-actions.ts)拥有浏览 我想知道 。

默认主题扩展在美人鱼图与独立内容图像之间共享一个全屏模式和泛/分区控制器. 保持增强与Markdown投影分离,并保存源元素. 图像必须装入,有非空的备选文本,并占用自己的段落;链接、内含、装饰和`data-no-zoom`图像保持其已有的相互作用。 图像视图通过100%控制显示内在大小 。 路由,语言,主题和源替换变化关闭了活动视图;主题处置释放了每个观察者,听众,以及滚动锁. 这个[viewer reference](.vitepress/theme/mermaid-viewer.ts)解释 SVG 隔离与验证.

原生代码组将其无线电控件保存在单独的表格中,因此复制的搜索节录无法清除页面所选择的平台. 搜索节录和MPA 构建显示每个命令基本上是块,因为标签切换不可用;[code-group adapter](.vitepress/code-groups.ts)联合国[focused tests](tests/code-groups.spec.ts)你不会要我和它和它在一起的

至少10个数据行的长表格会接收独立的文本过滤器和页面滚动标题. 过滤 较小的桌子保持不变。 继续过滤[theme adapter](.vitepress/theme/table-filter.ts),保留原生水平滚动,并留下原生的Markdown完成. 水合过程中插入的控件的初始散列导航账户 。 这个[focused tests](tests/table-filter.spec.ts)覆盖控制和生命周期的控制和寿命周期; 在生产浏览器构建中验证头头对齐和冷开式锚锚锁定链。
