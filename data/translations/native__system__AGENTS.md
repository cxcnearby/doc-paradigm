
这个工作空间拥有`@deepseek-ai/node-addon-system`:  Linux 键`landlock-run`禁闭可执行和POSIX`system.node`装订。 它共享root pnpm工作空间和锁文件;本地软件包有一个独立的版本并发布工作流程 好了,我们开始吧

□ 运行时规则

- Landlock's argv, 退出代码, 诊断, 和故障闭塞的定义[docs/cli-contract.md](docs/cli-contract.md)。在扩展另一个系统能力时不要更改它们。
- 发射装置只使用libc,静态地与musl连接. 其内核UAPI定义仍保留在 我不知道被审查的C源中.
- 节点绑定使用稳定的节点-API v8,从未使用NAN,V8 C++ API,或实验性节点接口. Linux glibc 和 musl addons 是明显的二进制; macOS 有自己的 Mach-O 捆绑.
- 捆绑群的尝试`LOCK_EX | LOCK_NB`并抓住那个工人的错觉 呼叫者通过完成拥有fd,并通过关闭释放其锁.
- aunt. - 怎么样?`./landlock-run`和`./flock`系独立的能力导出;该套件没有根导出。 既不导入加载加载。`./flock`仅在调用时加载;Windows保留了Harness现有的semaphore执行.
- 运行时二进制选择没有环境可变的覆盖。`NALR_REQUIRE_LANDLOCK`是一项仅限试验的执行要求。
- 没有安装时间编译回落。 失踪的Landlock二进制探测器无法使用;失踪的羊群捆绑拒绝收购,绝不默默地授予锁.

□布局和命令

`packages/entry/`拥有JavaScript,类型,以及可审计的C源. 平台包只持有二进制和元数据.`scripts/`拥有土建、包装、鉴定和释放;`test/`的相应动作

运行`pnpm build:ts`, `pnpm build:native`, `pnpm build:test-oracle`, `pnpm typecheck`, ỗ`pnpm test`在本目录中。 Linux 完整构建需要 musl-gcc; macOS 使用 cc. 仓库测试只通过根建立主机加元`build:native-system`脚本。 独立的···································濑(英语:Syscall fixture) · · · · · · · · · · · ·· · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · ·  你需要的 · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · 喽 · · · · · · · 

□包装和核查

- 说吧`os`/`cpu`和`prebuilds.json`是已检查的软件包矩阵。 CI从这个基质中衍生出跑者,在每种结构上以土生土长,在几个节点释放下测试相同的附加字节.
- Linux 软件包中包含`bin/landlock-run`, `bin/glibc/system.node`,和`bin/musl/system.node`中包含 macOS 软件包`bin/system.node`。这些能力不需要Windows平台软件包。
- 平台预包装拒绝缺失、未申报、格式错误、存档错误和非Node-API附加载荷。 启动器可执行性单独检查 。
- 平台柏油丸使用npm包来保存可执行权限。 该条目使用pnpm包进行工作空间版本转换.
- 包装式安装核查检查清单,在没有登记、字节夹有效载荷的情况下安装当地沥青球,并同时操作安装的羊群捆绑和Landlock的功能探测器。
- 构建产出不被忽略。 来源/消费者变化及其行为测试一起进行;保留双语README和独立的本土出版物。
