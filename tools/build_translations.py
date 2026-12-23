#!/usr/bin/env python3
"""Keep the careful Chinese translations for documents with no repo counterpart."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data" / "catalog.json"
OUT = ROOT / "data" / "translations"


def main() -> int:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    missing = []
    kept = 0
    for doc in catalog["docs"]:
        if doc.get("kind") == "alias" or not doc.get("contentFile"):
            continue
        if doc["path"].endswith(".zh.md") or doc.get("pairOf"):
            doc.pop("translationFile", None)
            doc.pop("translationSource", None)
            continue
        dest = OUT / doc["contentFile"]
        if not dest.exists():
            missing.append(doc["path"])
            continue
        doc["translationFile"] = doc["contentFile"]
        doc["translationSource"] = "careful"
        kept += 1

    catalog["counts"]["translations"] = kept
    catalog["counts"]["machineTranslations"] = 0
    catalog["counts"]["carefulTranslations"] = kept
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"careful": kept, "missing": missing}, indent=2, ensure_ascii=False))
    return 1 if missing else 0


if __name__ == "__main__":
    raise SystemExit(main())
