#!/usr/bin/env python3
"""Build the documentation-map catalog from a deepseek-harness checkout."""

from __future__ import annotations

import json
import os
import posixpath
import re
import sys
from pathlib import Path

SPECIMEN = Path(os.environ.get("SPECIMEN", "/tmp/study/deepseek-harness"))
ROOT = Path(__file__).resolve().parents[1]
OUT_DATA = ROOT / "data"
OUT_CONTENT = OUT_DATA / "content"
SUMMARIES_PATH = Path(__file__).with_name("standing_summaries.json")

COMMIT = "9e7a0955611d0ce6ad198b8b750cbb90ee1d120b"
REPO_URL = "https://github.com/deepseek-ai/deepseek-harness"

LINK_RE = re.compile(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)")
HEADING_RE = re.compile(r"^#\s+(.+)$", re.M)
STATUS_RE = re.compile(r"^Status:\s*(.+)$", re.M)
ARCHIVED_RE = re.compile(r"^Archived:\s*(.+)$", re.M)
FM_RE = re.compile(r"^---\n(.*?)\n---\n", re.S)

SKIP_PREFIXES = (
    "http://",
    "https://",
    "mailto:",
    "data:",
)

FIXTURE_AGENTS = "snapshots/session/"


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def rel(path: Path) -> str:
    return path.relative_to(SPECIMEN).as_posix()


def is_english_md(path: Path) -> bool:
    name = path.name
    return name.endswith(".md") and not name.endswith(".zh.md")


def collect_paths() -> dict[str, dict]:
    docs: dict[str, dict] = {}

    def add(path: str, kind: str, **extra):
        docs[path] = {"path": path, "kind": kind, **extra}

    add("README.md", "human-entry")
    add("AGENTS.md", "agents")
    add("CLAUDE.md", "alias", alias_of="AGENTS.md")

    for p in sorted(SPECIMEN.rglob("AGENTS.md")):
        r = rel(p)
        if r.startswith(FIXTURE_AGENTS):
            continue
        if r == "AGENTS.md":
            continue
        add(r, "agents")

    for p in sorted(SPECIMEN.rglob("CLAUDE.md")):
        r = rel(p)
        if r == "CLAUDE.md":
            continue
        target = os.path.relpath((p.parent / os.readlink(p)).resolve(), SPECIMEN)
        add(r, "alias", alias_of=target.replace("\\", "/"))

    for name in (
        "docs/AGENTS.md",
        "docs/architecture.md",
        "docs/testing.md",
        "docs/development.md",
        "docs/glossary.md",
        "docs/cordis-primer.md",
        "docs/session-format-status.md",
        "docs/i18n/README.md",
        "docs/i18n/terminology.md",
        "docs/i18n/translation-rules.md",
    ):
        add(name, "docs")

    for folder, kind in (
        ("docs/core-guidelines", "guideline"),
        ("docs/defensive-patterns", "defensive"),
        ("docs/cookbook", "cookbook"),
        ("docs/subsystems", "subsystem"),
    ):
        for p in sorted((SPECIMEN / folder).glob("*.md")):
            if is_english_md(p):
                add(rel(p), kind)

    add(".agents/notes/README.md", "notes-index")
    add(".agents/notes/AGENTS.md", "agents")
    add(".agents/notes/implemented/AGENTS.md", "agents")
    add(".agents/notes/archived/AGENTS.md", "agents")
    add(".agents/notes/implemented/CLAUDE.md", "alias", alias_of=".agents/notes/implemented/AGENTS.md")

    for skill_md in sorted((SPECIMEN / ".agents/skills").glob("*/SKILL.md")):
        add(rel(skill_md), "skill")
        skill_dir = skill_md.parent
        for extra in sorted(skill_dir.rglob("*.md")):
            if extra.name == "SKILL.md":
                continue
            if is_english_md(extra):
                add(rel(extra), "skill-ref")

    add("packages/README.md", "package-contract")
    add("packages/session/session-persistence-jsonl/README.md", "package-contract")

    note_roots = {
        "proposed": True,
        "implemented": True,
        "rejected": True,
        "archived": False,
    }
    for life, full in note_roots.items():
        base = SPECIMEN / ".agents/notes" / life
        if not base.exists():
            continue
        for p in sorted(base.rglob("*.md")):
            if not is_english_md(p):
                continue
            if p.name in {"AGENTS.md", "README.md"}:
                continue
            add(rel(p), "note", lifecycle=life, full_body=full)

    english_paths = [path for path, meta in docs.items() if meta["kind"] != "alias"]
    for path in english_paths:
        zh = path[:-3] + ".zh.md" if path.endswith(".md") else None
        if not zh:
            continue
        zh_src = SPECIMEN / zh
        if not zh_src.exists():
            continue
        meta = docs[path]
        extra = {k: v for k, v in meta.items() if k not in {"path", "kind"}}
        add(zh, meta["kind"], lang="zh", pair_of=path, **extra)
        docs[path]["lang"] = "en"
        docs[path]["pair_of"] = zh

    return docs


def parse_frontmatter(text: str) -> dict:
    m = FM_RE.match(text)
    if not m:
        return {}
    data = {}
    for line in m.group(1).splitlines():
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        data[k.strip()] = v.strip().strip('"').strip("'")
    return data


def first_heading(text: str) -> str | None:
    m = HEADING_RE.search(text)
    return m.group(1).strip() if m else None


def first_paragraph(text: str) -> str:
    body = FM_RE.sub("", text, count=1)
    lines = []
    started = False
    for line in body.splitlines():
        s = line.strip()
        if not s:
            if started:
                break
            continue
        if s.startswith("#") or s.startswith("|") or s.startswith("```") or s.startswith("English |") or s.startswith("[English]"):
            if started:
                break
            continue
        if s.startswith("Status:") or s.startswith("Archived:"):
            continue
        started = True
        lines.append(s)
        if len(" ".join(lines)) > 280:
            break
    para = " ".join(lines)
    para = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", para)
    para = para.replace("**", "").replace("`", "")
    return para[:320]


def problem_excerpt(text: str) -> str:
    m = re.search(r"^## (?:Problem|问题)\s*\n+(.*?)(?=\n## |\Z)", text, re.S | re.M)
    if not m:
        return first_paragraph(text)
    chunk = m.group(1).strip()
    chunk = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", chunk)
    chunk = chunk.replace("**", "").replace("`", "")
    chunk = re.sub(r"\s+", " ", chunk)
    return chunk[:360]


def resolve_href(src: str, href: str) -> str | None:
    href = href.strip()
    if not href or href.startswith("#"):
        return None
    raw = href.split()[0]
    if raw.startswith(SKIP_PREFIXES):
        return None
    path = raw.split("#", 1)[0]
    if not path:
        return None
    if path.startswith("/"):
        joined = path.lstrip("/")
    else:
        joined = posixpath.normpath(posixpath.join(posixpath.dirname(src), path))
    if joined.startswith("../"):
        return None
    return joined


READ_FOLLOW_RE = re.compile(
    r"(?:Read and follow|read and follow|阅读并遵循|请阅读并遵循)",
    re.I,
)
READ_RE = re.compile(r"(?:\bRead\b|\bread\b|请先阅读|请阅读|阅读)")
FOLLOW_RE = re.compile(r"(?:\bFollow\b|\bfollow\b|遵循)")


def classify_relation(window: str) -> str:
    clause = re.split(r"[.;。；\n]", window)[-1][-90:]
    if READ_FOLLOW_RE.search(clause):
        return "read-follow"
    if READ_RE.search(clause):
        return "read"
    if FOLLOW_RE.search(clause):
        return "follow"
    return "reference"


def stronger_relation(current: str, incoming: str) -> str:
    rank = {"reference": 0, "follow": 1, "read": 2, "read-follow": 3}
    return incoming if rank.get(incoming, 0) > rank.get(current, 0) else current


def extract_links(src: str, text: str) -> list[dict]:
    found = []
    index = {}
    for match in LINK_RE.finditer(text):
        label = match.group(1).strip()
        href = match.group(2).strip()
        target = resolve_href(src, href)
        if not target:
            continue
        relation = classify_relation(text[: match.start()])
        key = (target, label)
        if key in index:
            found[index[key]]["relation"] = stronger_relation(found[index[key]]["relation"], relation)
            continue
        index[key] = len(found)
        found.append(
            {
                "label": label,
                "href": href,
                "target": target,
                "relation": relation,
            }
        )
    return found


def content_filename(path: str) -> str:
    return path.replace("/", "__")


def note_role(life: str) -> str:
    return {
        "proposed": "尚未落地的提案。代理实现前可阅读其 Proposal、验收与风险；不得把 proposed 笔记归档，过时提案应拒绝。",
        "implemented": "已落地决策的现行理由。代理改动相关路径、符号或默认值时，必须在同一变更中更新本笔记中的事实，但不得改写成另一个决定。",
        "rejected": "已拒绝的提案。仅在其理由仍能阻止一个诱人且有意义的错误时保留；否则应删除完整三联件。",
        "archived": "冻结的历史决策记录。不得编辑，也不得当作现行行为的权威。活跃文档可以在有意引用历史时链入。",
    }[life]


def auto_summary(meta: dict, text: str, outbound_in_map: list[str]) -> dict:
    path = meta["path"]
    kind = meta["kind"]
    heading = first_heading(text) or path
    cites = "、".join(outbound_in_map[:8]) if outbound_in_map else "本文没有解析到地图内的 Markdown 链接"
    if len(outbound_in_map) > 8:
        cites += f" 等 {len(outbound_in_map)} 个目标"

    if kind == "note":
        life = meta["lifecycle"]
        status = STATUS_RE.search(text)
        archived = ARCHIVED_RE.search(text)
        status_s = status.group(1).strip() if status else life
        problem = problem_excerpt(text)
        extra = f" Archived: {archived.group(1).strip()}。" if archived else ""
        lang_note = "这是中文对照页。" if meta.get("lang") == "zh" else ""
        pair = meta.get("pair_of")
        pair_note = f"配对页是 {pair}。" if pair else ""
        return {
            "purpose": f"{lang_note}Agent Note「{heading.replace('Agent Note: ', '')}」。Status: {status_s}。{extra}问题摘要：{problem}",
            "routing": f"{pair_note}路径编码生命周期与类别。文内 Markdown 链接指向：{cites}。",
            "role": note_role(life),
        }

    if kind == "subsystem":
        owns = first_paragraph(text)
        return {
            "purpose": f"子系统参考页「{heading}」。{owns}",
            "routing": f"由 docs/subsystems/README.md 索引。本页链到：{cites}。architecture.md 写跨子系统行为，本页写本子系统词汇与接线。",
            "role": "代理改该子系统的类型、语义或 Cordis API 时，docs/AGENTS.md 要求在同一变更中更新所属子系统页。类型粘贴由 verify-type-equiv 检查。",
        }

    if kind == "cookbook":
        return {
            "purpose": f"Cookbook 程序页「{heading}」。{first_paragraph(text)}",
            "routing": f"docs/AGENTS.md 把 cookbook 定为带编号核对步骤的 how-to，设计理由应链到 Agent Note。本页链到：{cites}。",
            "role": "代理执行对应扩展或评审程序时按本页逐步操作。它不承担 standing orders，也不存放决策理由。",
        }

    if kind == "guideline":
        return {
            "purpose": f"Core Guidelines 页面「{heading}」。{first_paragraph(text)}",
            "routing": f"由 docs/core-guidelines/README.md 编目。本页链到：{cites}。",
            "role": "代理写代码时遵循本页规则；完成变更前对照规则复查，违反时用规则 ID 引用。",
        }

    if kind == "defensive":
        return {
            "purpose": f"防御性评审规则页「{heading}」。{first_paragraph(text)}",
            "routing": f"由 docs/defensive-patterns/README.md 按工件路由。本页链到：{cites}。",
            "role": "代理改对应表面前阅读本页。评审按页内判定条件检查，而不是凭记忆对照。",
        }

    if kind == "skill":
        fm = parse_frontmatter(text)
        desc = fm.get("description", first_paragraph(text))
        flags = []
        if fm.get("disable-model-invocation") == "true":
            flags.append("disable-model-invocation: true")
        if "user-invocable" in fm:
            flags.append(f"user-invocable: {fm['user-invocable']}")
        flag_s = (" 调用标记：" + "，".join(flags) + "。") if flags else ""
        return {
            "purpose": f"仓库开发 skill「{fm.get('name', heading)}」。{desc}{flag_s}",
            "routing": f"产品先注入可被模型调用的 skill 名称与描述；全文需按名加载。本页链到：{cites}。",
            "role": "代理遇到该 skill 描述中的任务时加载全文。docs/AGENTS.md 规定 skill 放可复用工作流，不放产品与运行时合同。",
        }

    if kind == "skill-ref":
        return {
            "purpose": f"Skill 参考文件「{heading}」。{first_paragraph(text)}",
            "routing": f"由所属 SKILL.md 按需链接。本页链到：{cites}。dsh-doc-writing 要求只加载任务需要的参考，避免深层参考链。",
            "role": "代理仅在所属 skill 指示时打开本页，不把参考文件当作每次会话的 standing orders。",
        }

    if kind == "package-contract":
        return {
            "purpose": f"包合同文档「{heading}」。{first_paragraph(text)}",
            "routing": f"packages/README.md 规定包 README 合同。本页链到：{cites}。",
            "role": "代理改该包行为时同步更新 README 与 JSDoc。全库 499 份包 README 未全部收入；本页代表合同规则或格式样例。",
        }

    if kind == "agents":
        return {
            "purpose": f"子树 standing orders「{path}」。{first_paragraph(text)}",
            "routing": f"docs/AGENTS.md 规定子树 AGENTS.md 只放该子树特有命令。本页链到：{cites}。",
            "role": "代理改该子树时加载。产品指令链要等触及该目录后才注入嵌套 AGENTS.md。",
        }

    return {
        "purpose": f"{heading}。{first_paragraph(text)}",
        "routing": f"本页链到：{cites}。",
        "role": "属于本仓库约束与项目开发文档体系。代理改相关代码或文档时按文内指向继续阅读所有者页面。",
    }


def format_summary(parts: dict) -> str:
    return (
        f"目的：{parts['purpose']}\n\n"
        f"引用与路由：{parts['routing']}\n\n"
        f"代理改代码或改文档时的角色：{parts['role']}"
    )


def excerpt_archived(text: str, path: str) -> str:
    heading = first_heading(text) or path
    status = STATUS_RE.search(text)
    archived = ARCHIVED_RE.search(text)
    problem = problem_excerpt(text)
    lines = [
        f"# {heading}",
        "",
        f"Status: {status.group(1).strip() if status else 'implemented'}",
    ]
    if archived:
        lines.append(f"Archived: {archived.group(1).strip()}")
    lines += [
        "",
        "> 本页属于归档样本策略：地图展示完整归档树，但未收录每一份归档正文。下面只保留标题、状态和 Problem 摘要，均摘自该文件本身。",
        "",
        "## 问题" if path.endswith(".zh.md") else "## Problem",
        "",
        problem,
        "",
        f"源路径：`{path}`",
    ]
    return "\n".join(lines) + "\n"


def cited_archived_targets(docs: dict[str, dict], bodies: dict[str, str]) -> set[str]:
    cited = set()
    standing_kinds = {
        "agents",
        "docs",
        "guideline",
        "defensive",
        "cookbook",
        "subsystem",
        "skill",
        "skill-ref",
        "package-contract",
        "notes-index",
        "human-entry",
        "note",
    }
    for path, meta in docs.items():
        if meta["kind"] == "alias":
            continue
        if meta.get("lifecycle") == "archived":
            continue
        if meta["kind"] not in standing_kinds and meta["kind"] != "note":
            continue
        text = bodies.get(path, "")
        for link in extract_links(path, text):
            t = link["target"]
            if t.startswith(".agents/notes/archived/") and t.endswith((".md", ".zh.md")) and not t.endswith("AGENTS.md"):
                cited.add(t)
                if t.endswith(".zh.md"):
                    cited.add(t[: -len(".zh.md")] + ".md")
                elif t.endswith(".md"):
                    cited.add(t[: -len(".md")] + ".zh.md")
    return cited


def main() -> int:
    if not SPECIMEN.exists():
        print(f"specimen not found: {SPECIMEN}", file=sys.stderr)
        return 1

    standing = json.loads(SUMMARIES_PATH.read_text(encoding="utf-8"))
    docs = collect_paths()

    raw_bodies: dict[str, str] = {}
    for path, meta in docs.items():
        src = SPECIMEN / path
        if meta["kind"] == "alias":
            raw_bodies[path] = f"Alias of `{meta['alias_of']}`.\n"
            continue
        if not src.exists():
            print(f"missing {path}", file=sys.stderr)
            continue
        raw_bodies[path] = read_text(src)

    cited_archived = cited_archived_targets(docs, raw_bodies)

    # Always include a few archived notes named by standing summaries / well-known citations.
    for extra in (
        ".agents/notes/archived/process/2026-07-04-doc-tiers-and-budgets.md",
        ".agents/notes/archived/process/2026-07-05-uniform-agent-note-format.md",
        ".agents/notes/archived/process/2026-09-23-section-keyed-translation-pairing-records.md",
        ".agents/notes/archived/testing/2026-10-07-memory-limited-benchmarks.md",
        ".agents/notes/archived/process/2026-09-09-blacksmith-failover-leg.md",
    ):
        if extra in docs:
            cited_archived.add(extra)
            zh_extra = extra[:-3] + ".zh.md"
            if zh_extra in docs:
                cited_archived.add(zh_extra)

    OUT_CONTENT.mkdir(parents=True, exist_ok=True)
    for old in OUT_CONTENT.glob("*"):
        old.unlink()

    catalog_docs = []
    path_set = set(docs)
    inbound: dict[str, list[dict]] = {p: [] for p in docs}

    resolved_docs = {}
    for path, meta in docs.items():
        text = raw_bodies.get(path, "")
        canonical = meta.get("alias_of", path)
        links = [] if meta["kind"] == "alias" else extract_links(path, text)
        outbound = []
        for link in links:
            target = link["target"]
            in_map = target in path_set
            # Directory links: try README.md
            if not in_map:
                readme_name = "README.zh.md" if path.endswith(".zh.md") else "README.md"
                readme = target.rstrip("/") + "/" + readme_name
                if readme in path_set:
                    target = readme
                    in_map = True
                elif readme_name == "README.zh.md":
                    fallback = target.rstrip("/") + "/README.md"
                    if fallback in path_set:
                        target = fallback
                        in_map = True
            outbound.append(
                {
                    "label": link["label"],
                    "href": link["href"],
                    "target": target,
                    "inMap": in_map,
                    "relation": link.get("relation", "reference"),
                }
            )
            if in_map and target != path:
                inbound[target].append(
                    {
                        "from": path,
                        "label": link["label"],
                        "relation": link.get("relation", "reference"),
                    }
                )

        full_body = True
        body_note = None
        stored = text
        if meta.get("lifecycle") == "archived" and path not in cited_archived:
            full_body = False
            body_note = "archived-excerpt"
            stored = excerpt_archived(text, path)
        elif meta.get("lifecycle") == "archived":
            body_note = "archived-cited-full"

        if meta["kind"] != "alias":
            (OUT_CONTENT / content_filename(path)).write_text(stored, encoding="utf-8")

        in_map_targets = []
        seen_t = set()
        for item in outbound:
            if item["inMap"] and item["target"] not in seen_t and item["target"] != canonical:
                seen_t.add(item["target"])
                in_map_targets.append(item["target"])

        if path in standing:
            summary = format_summary(standing[path])
        elif canonical in standing and meta["kind"] == "alias":
            summary = format_summary(standing[canonical])
        elif meta.get("lang") == "zh" and meta.get("pair_of") in standing:
            base = standing[meta["pair_of"]]
            cites = "、".join(in_map_targets[:8]) if in_map_targets else "本文没有解析到地图内的 Markdown 链接"
            if len(in_map_targets) > 8:
                cites += f" 等 {len(in_map_targets)} 个目标"
            summary = format_summary(
                {
                    "purpose": f"这是 {meta['pair_of']} 的中文对照页。{base['purpose']} 中文页首段：{first_paragraph(text)}",
                    "routing": f"配对英文页是 {meta['pair_of']}。本中文页的 Markdown 链接指向：{cites}。{base['routing']}",
                    "role": base["role"],
                }
            )
        else:
            summary = format_summary(auto_summary(meta, text, in_map_targets))

        title = first_heading(text) or path.split("/")[-1]
        if meta["kind"] == "alias":
            title = f"{path} → {canonical}"

        entry = {
            "path": path,
            "title": title,
            "kind": meta["kind"],
            "summary": summary,
            "outbound": outbound,
            "hasBody": meta["kind"] != "alias",
            "fullBody": full_body if meta["kind"] != "alias" else False,
            "bodyNote": body_note,
            "contentFile": None if meta["kind"] == "alias" else content_filename(path),
        }
        if "alias_of" in meta:
            entry["aliasOf"] = meta["alias_of"]
        if "lifecycle" in meta:
            entry["lifecycle"] = meta["lifecycle"]
        if meta.get("lang"):
            entry["lang"] = meta["lang"]
        if meta.get("pair_of"):
            entry["pairOf"] = meta["pair_of"]
        resolved_docs[path] = entry

    for path, entry in resolved_docs.items():
        # unique inbound
        seen = set()
        uniq = []
        for item in inbound[path]:
            key = (item["from"], item["label"])
            if key in seen:
                continue
            seen.add(key)
            uniq.append(item)
        entry["inbound"] = uniq
        catalog_docs.append(entry)

    catalog_docs.sort(key=lambda d: d["path"])

    archived_total = sum(1 for d in catalog_docs if d.get("lifecycle") == "archived" and d.get("lang") != "zh")
    archived_full = sum(1 for d in catalog_docs if d.get("bodyNote") == "archived-cited-full" and d.get("lang") != "zh")
    archived_excerpt = sum(1 for d in catalog_docs if d.get("bodyNote") == "archived-excerpt" and d.get("lang") != "zh")
    chinese_total = sum(1 for d in catalog_docs if d.get("lang") == "zh")

    catalog = {
        "specimen": {
            "repo": REPO_URL,
            "branch": "master",
            "commit": COMMIT,
            "commitTime": "2026-12-17 19:31:37 +0800",
            "subject": "Merge pull request #10732 from deepseek-harness/worktree-sync-release-dsh-0.3.0-0.3.0-rc.4-to-master",
        },
        "scope": {
            "focus": "constraint and project-development documents for agents changing this repository",
            "archivedPolicy": (
                f"Show the full archived tree ({archived_total} English notes). "
                f"Include full bodies for {archived_full} archived notes cited by in-scope standing documents "
                f"or named as historical rationale. Remaining {archived_excerpt} archived notes open as "
                "title/status/Problem excerpts extracted from the files, not the full body."
            ),
            "omitted": [
                "snapshot fixture AGENTS.md files under snapshots/session/",
                "the full product manual: docs/user/, generated catalogs, upgrade guides, persistence catalogs",
                "the remaining ~497 package READMEs; contract rules live in packages/README.md and docs/cookbook/adding-a-package.md, with session-persistence-jsonl as the format example",
                "Chinese pages are included only when the specimen actually has a .zh.md counterpart; AGENTS.md and other English-only instruction files stay English-only",
            ],
        },
        "counts": {
            "documents": len(catalog_docs),
            "withBody": sum(1 for d in catalog_docs if d["hasBody"]),
            "chineseDocuments": chinese_total,
            "archivedTotal": archived_total,
            "archivedFull": archived_full,
            "archivedExcerpt": archived_excerpt,
        },
        "docs": catalog_docs,
    }

    OUT_DATA.mkdir(parents=True, exist_ok=True)
    (OUT_DATA / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(json.dumps(catalog["counts"], indent=2))
    print("cited archived", len(cited_archived))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
