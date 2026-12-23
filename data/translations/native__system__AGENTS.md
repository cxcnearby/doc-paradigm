# AGENTS.md

本工作区负责 `@deepseek-ai/node-addon-system`：Linux `landlock-run` 约束可执行文件，以及 POSIX `system.node` 绑定。它共享根 pnpm 工作区与 lockfile；原生包有一套独立的版本与发布工作流。

## 运行时规则

- Landlock 的 argv、退出码、诊断与失败即关闭的约束定义在 [docs/cli-contract.md](docs/cli-contract.md)。扩展另一项系统能力时不要改动它们。
- 启动器只使用 libc，并静态链接 musl。其内核 UAPI 定义保留在经评审的 C 源中。
- Node 绑定使用稳定的 Node-API v8，绝不使用 NAN、V8 C++ API 或实验性 Node 接口。Linux glibc 与 musl 插件是不同的二进制；macOS 有自己的 Mach-O 包。
- flock 绑定在异步工作中只尝试 `LOCK_EX | LOCK_NB`，并在该 worker 上捕获 errno。调用方在完成之前持有该 fd，并通过关闭它来释放其锁。
- `./landlock-run` 与 `./flock` 是独立的能力导出；该包没有根导出。任一导入都不会加载该插件。`./flock` 仅在被调用时加载它；Windows 保留 Harness 现有的信号量实现。
- 运行时二进制选择没有环境变量覆盖。`NALR_REQUIRE_LANDLOCK` 是仅测试使用的强制要求。
- 没有安装时编译回退。缺失的 Landlock 二进制探测为不可用；缺失的 flock 绑定拒绝获取，绝不静默授予锁。

## 布局与命令

`packages/entry/` 负责 JavaScript、类型与可审计的 C 源。平台包只持有二进制与元数据。`scripts/` 负责原生构建、打包、校验与发布；`test/` 负责真实进程与锁行为。

在本目录运行 `pnpm build:ts`、`pnpm build:native`、`pnpm build:test-oracle`、`pnpm typecheck` 与 `pnpm test`。Linux 完整构建需要 musl-gcc；macOS 使用 cc。仓库测试只通过根目录的 `build:native-system` 脚本构建其宿主插件。独立的 syscall fixture（测试前置数据）仅用于测试，从不进入已发布的平台包。

## 打包与校验

- `os`/`cpu` 与 `prebuilds.json` 是已签入的包矩阵。CI 从该矩阵推导 runner，在每种架构上原生构建，并在若干 Node 发布下测试相同的插件字节。
- Linux 包包含 `bin/landlock-run`、`bin/glibc/system.node` 与 `bin/musl/system.node`。macOS 包包含 `bin/system.node`。这些能力不需要 Windows 平台包。
- 平台 prepack 拒绝缺失、未声明、格式错误、架构错误以及非 Node-API 的插件载荷。启动器可执行性另行检查。
- 平台 tarball 使用 npm pack 以保留可执行权限。入口使用 pnpm pack 做工作区版本转换。
- 打包安装校验检查 manifest（元数据清单），在没有注册表的情况下安装本地 tarball，按字节固定载荷，并同时演练已安装的 flock 绑定与 Landlock 的功能探测。
- 构建产物保持被忽略。源/消费方变更及其行为测试一起落地；保留双语 README 与独立的原生发布。
