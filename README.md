# doc-paradigm

DeepSeek Harness 文档体系地图。页面展示该仓库里约束编码代理改代码、改文档的项目开发文档，而不是产品运行手册。与代理的交互主要以英文进行；本页用中文呈现，源文档保持原文。文件夹树可展开折叠，中英对照成组显示。引用列表标出目标文件夹，以及原文中的阅读、遵循或普通引用关系。有 `.zh.md` 对照的文档会在树中同时列出英文页和中文页。`AGENTS.md` 按仓库原样只保留英文。

标本提交：`9e7a0955611d0ce6ad198b8b750cbb90ee1d120b`（`deepseek-ai/deepseek-harness` `master`）。

## 本地打开

在仓库根目录启动静态服务：

```sh
python3 -m http.server 8765
```

浏览器访问 [http://127.0.0.1:8765/](http://127.0.0.1:8765/)。

## 重建数据

需要本机有标本检出，默认路径 `/tmp/study/deepseek-harness`：

```sh
python3 tools/build_map.py
```
