# AGENTS.md — 性能基准

本树负责必需的、仓库级性能检查，其被测用户路径跨越包的所有权。包本地诊断仍放在负责它们的位置旁边，并使用 `.perf.ts` 后缀，而不加入 `test:bench`。

- 按被测用户路径组织基准，每条路径一个目录。不要镜像包树。
- Host 用例使用 `*.bench.ts`；Client 面用例使用 `*.bench.client.ts`。Worker、fixture（测试前置数据）与支持模块不带基准后缀。
- 私有的 `@deepseek-ai/dsh-benchmarks` 工作区负责仅基准使用的依赖。`test:bench` 在 Vitest 编排之前构建工作区库与 `benchmarks/.dsh-build/` worker。计时的 CPU 工作在这些 worker 中于普通 Node 下运行，没有 TypeScript loader；运行时包导入必须解析到已构建的 `lib/` 入口。
- 浏览器工作流用例通过共享的已交付组合 Web 脚手架驱动已构建的 Client 包。把它的源解析测试 Host 与已发布 Host 证据分开报告；两帧动画证明的是一次渲染机会，而不是硬件呈现。每个样本使用全新浏览器与私有脚手架世界。
- 从经评审的常量合成固定输入。绝不使用已记录的 Session、用户材料、环境中的仓库或网络服务。
- 在带有私有 `mkdtemp` 根的全新子进程中运行进程级墙钟与保留内存样本。纯同步折叠为每个样本创建全新对象图，并且不得改动进程全局状态。约束每一个子进程，等待其退出，并在失败以及成功之后移除所拥有的根。
- 在断言每一个有预算的墙钟终点之前，把它传给 `recordTimings`（来自 `support/scaling-report.ts`），并附上说明其测量内容以及影响哪一用户场景的 `BenchmarkCase`。当 worker 能够测量时，给每个终点同一区间上的进程 CPU 时间，否则给出带注释的存储等待份额；省略包含节奏等待或固定等待的终点。把整进程峰值 RSS 传给 `recordPeakMemory`。配置位于 `support/machine-profiles.ts`；每次运行写入 `.dsh-report/report.html`，CI 从 `node 24 / benchmark report` 中的两个基准阶段作业渲染一页，并作为 `benchmark-report` 产物发布。
- 把参考机预期与共享 CI 时间尺度及方差余量分开记录。不要把时间尺度应用到内存或无量纲比率。
- 失败的阶段会端到端重跑一次，因此共享 runner 上的一次缓慢测量会得到第二次完整测量。预算不变，真正的回归会让两次尝试都失败。
- 报告足以解释每一项判定的原始与汇总测量，包括预算使用的是中位数、最小值、绝对值还是比率。执行经评审的源常量；环境变量不得覆盖性能预算。
- 把场景专用支持放在其基准旁边。只有在至少两个基准目录需要同一行为之后，才把辅助函数移入 `benchmarks/support/`。
- 走生产入口。不要复制产品算法、仅为测量而添加生产导出，或把基准完成变成重复的语义断言。
- 当没有公开 Node 导出暴露被测用户路径时，已编译的 worker 可以捆绑私有集成适配器。保持包导入为外部，以便产品服务通过其已构建的包导出解析。Worker 从源码捆绑工作区包的 `/client` 子路径，该包声明了 `dsh.client`，因为其已构建的 `lib/client.js` 会向浏览器模块 loader 注册；其余每一个包导入都保持外部（[`tsdown.config.ts`](tsdown.config.ts)）。
- 在负责它的 Agent Note 中记录工作负载、计时边界、内存终点、校准参考、备选方案与已知排除项。
- `pnpm run test:bench:memory 4g|8g` 在上限为 4 或 8 GiB、无 swap 的 cgroup 内，以不变预算重跑 [run-memory-pressure-bench.ts](../scripts/run-memory-pressure-bench.ts) 中列出的文件。当某个文件加入该列表时，使其预算在两种上限下都有效（[已归档校准笔记](../.agents/notes/archived/testing/2026-10-07-memory-limited-benchmarks.md)）。
