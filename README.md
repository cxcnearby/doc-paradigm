# doc-paradigm

DeepSeek Harness 文档体系地图。页面展示该仓库里约束编码代理改代码、改文档的项目开发文档，而不是产品运行手册。与代理的交互主要以英文进行；本页用中文呈现，便于读者理解。有仓库 `.zh.md` 对照的文档直接显示该中文文件。没有对照的文档显示标明为译文的中文，并可查看英文原文。文件夹结构和引用关系用可点击的图形展示。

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
python3 tools/build_translations.py
```

`build_translations.py` 只核对已有的仔细译文，不会重新生成机器翻译。
