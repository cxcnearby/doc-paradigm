# AGENTS.md — 仓库脚本

门禁脚本以无 shell 方式调用 pnpm，在摄入时把仓库相对 glob 路径规范化为 `/`，并把平台适配留在需要它的门禁中，而不是共享平台层。源所有权门禁使用感知语法的发现，防范空语料或被收窄的语料，并测试每一种会改变其检测边界的准入／排除形态。

脚本 spec 并发运行；通过拆除拥有每一个端口、临时路径与子进程（[执行模型](../docs/testing.md#how-specs-execute)、[可靠性 skill（技能）](../.agents/skills/dsh-ci-test-reliability/SKILL.md)）。

编译器调用经由 [typescript-compiler.ts](typescript-compiler.ts)（`tsc-compat`；选择与 CLI（命令行界面）规则见 [development.md](../docs/development.md#typescript-project-layout)）。在脚本内部，于命令开始时用 `resolveCommandCompiler` 解析一次编译器，用 `implementationArgs` 启动各步骤，把 `CI`／实验开关的读取留给 `resolveCompilerSelection`，并把任何实现差异放进该模块的表中，而不是在调用方分支。
