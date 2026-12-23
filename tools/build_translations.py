#!/usr/bin/env python3
"""Build Chinese translation views for the English document map."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

os.environ.setdefault("ARGOS_CHUNK_TYPE", "MINISBD")

SPECIMEN = Path(os.environ.get("SPECIMEN", "/tmp/study/deepseek-harness"))
ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data" / "catalog.json"
CONTENT = ROOT / "data" / "content"
OUT = ROOT / "data" / "translations"

FENCE_RE = re.compile(r"(```.*?```)", re.S)
INLINE_RE = re.compile(r"(`[^`]+`)")
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
SWITCH_RE = re.compile(r"^\[English\]\([^)]+\)\s*\|\s*中文\s*$", re.M)
EN_SWITCH_RE = re.compile(r"^English\s*\|\s*\[中文\]\([^)]+\)\s*$", re.M)


def rewrite_zh_links(text: str) -> str:
    def repl(match: re.Match) -> str:
        label, href = match.group(1), match.group(2)
        path, frag = (href.split("#", 1) + [""])[:2]
        if path.endswith(".zh.md"):
            path = path[: -len(".zh.md")] + ".md"
        rebuilt = path + (f"#{frag}" if frag else "")
        return f"[{label}]({rebuilt})"

    return LINK_RE.sub(repl, text)


def official_translation(english_path: str, english_body: str, excerpt: bool) -> str | None:
    zh_path = SPECIMEN / (english_path[: -len(".md")] + ".zh.md")
    if not zh_path.exists():
        return None
    text = zh_path.read_text(encoding="utf-8")
    text = SWITCH_RE.sub("", text)
    text = rewrite_zh_links(text)
    if excerpt:
        heading = re.search(r"^#\s+(.+)$", text, re.M)
        status = re.search(r"^Status:\s*(.+)$", text, re.M)
        archived = re.search(r"^Archived:\s*(.+)$", text, re.M)
        problem = re.search(r"^## (?:Problem|问题)\s*\n+(.*?)(?=\n## |\Z)", text, re.S | re.M)
        chunk = problem.group(1).strip() if problem else text[:400]
        lines = [
            f"# {heading.group(1).strip() if heading else english_path}",
            "",
            f"Status: {status.group(1).strip() if status else 'implemented'}",
        ]
        if archived:
            lines.append(f"Archived: {archived.group(1).strip()}")
        lines += [
            "",
            "> 归档正文未全文收录。下面是该英文文档对应中文文本中的标题、状态和问题摘要。",
            "",
            "## 问题",
            "",
            chunk,
            "",
            f"源路径：`{english_path}`",
        ]
        return "\n".join(lines) + "\n"
    return text


def translate_prose(text: str) -> str:
    import argostranslate.translate

    if not text.strip():
        return text
    # Keep very short tokens and pure punctuation unchanged.
    if not re.search(r"[A-Za-z]", text):
        return text
    try:
        return argostranslate.translate.translate(text, "en", "zh")
    except Exception:
        return text


def protect_markup(text: str) -> tuple[str, list[str]]:
    held: list[str] = []

    def hold(value: str) -> str:
        held.append(value)
        return f"ZZ{len(held) - 1}ZZ"

    text = INLINE_RE.sub(lambda m: hold(m.group(0)), text)

    def hold_link(match: re.Match) -> str:
        label = match.group(1)
        href = match.group(2)
        return f"[{label}]({hold(href)})"

    text = LINK_RE.sub(hold_link, text)
    return text, held


def restore_markup(text: str, held: list[str]) -> str:
    def repl(match: re.Match) -> str:
        idx = int(match.group(1))
        return held[idx] if 0 <= idx < len(held) else match.group(0)

    return re.sub(r"Z\s*Z\s*(\d+)\s*Z\s*Z", repl, text)


SPAN_RE = re.compile(r"(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?://[^\s)]+)")


def machine_translate(markdown: str) -> str:
    parts = FENCE_RE.split(markdown)
    out = []
    for part in parts:
        if part.startswith("```"):
            out.append(part)
            continue
        pieces = SPAN_RE.split(part)
        translated = []
        for piece in pieces:
            if not piece:
                continue
            if SPAN_RE.fullmatch(piece):
                translated.append(piece)
            else:
                translated.append(translate_prose(piece) if re.search(r"[A-Za-z]", piece) else piece)
        out.append("".join(translated))
    text = "".join(out)
    if text.startswith("{\\fn"):
        text = text.split("\n", 1)[-1]
    return text


def main() -> int:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*"):
        old.unlink()

    machine = 0
    skipped = 0
    for doc in catalog["docs"]:
        doc.pop("translationFile", None)
        doc.pop("translationSource", None)
        if doc["kind"] == "alias" or not doc.get("contentFile"):
            continue
        if doc["path"].endswith(".zh.md") or doc.get("pairOf"):
            skipped += 1
            continue
        english = (CONTENT / doc["contentFile"]).read_text(encoding="utf-8")
        print(f"machine {doc['path']}", flush=True)
        translated = machine_translate(english)
        dest = OUT / doc["contentFile"]
        dest.write_text(translated, encoding="utf-8")
        doc["translationFile"] = doc["contentFile"]
        doc["translationSource"] = "machine"
        machine += 1

    catalog["counts"]["translations"] = machine
    catalog["counts"]["machineTranslations"] = machine
    catalog["counts"]["chineseCounterparts"] = skipped
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"machine": machine, "skippedBecauseChineseCounterpart": skipped}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
