"""Checks the Chicago trip conversations (content/trip/en.json).

They are written in Mylingo's English format (docs/영어-레슨-형식.md) and
checked with Mylingo's own validator (vendor/mylingo/tools/validate_en.py):

  - every sentence I say: blocks and roles match, ends with . ? !, traps
  - every other line has en and ko
  - every `item` a line points to exists in Mylingo's English course
  - dialogue ids are unique, and each has at least one line of mine

usage: python scripts/check-trip-en.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "vendor" / "mylingo" / "tools"
if not TOOLS.exists():
    sys.exit("vendor/mylingo is empty. Run: git submodule update --init")
sys.path.insert(0, str(TOOLS))
from validate_en import Checker  # noqa: E402

TRIP = ROOT / "content" / "trip" / "en.json"


def main() -> int:
    unit = json.loads(TRIP.read_text(encoding="utf-8"))

    mylingo_items = set()
    mylingo_dialogues = set()
    for f in (ROOT / "vendor" / "mylingo" / "content" / "en").glob("unit*.json"):
        u = json.loads(f.read_text(encoding="utf-8"))
        mylingo_items |= {i["id"] for i in u["items"]}
        mylingo_dialogues |= {d["id"] for d in u.get("dialogues", [])}

    check = Checker()
    seen = set()
    for d in unit["dialogues"]:
        did = d["id"]
        if did in seen or did in mylingo_dialogues:
            check.err(did, "duplicate dialogue id")
        seen.add(did)
        if not (d.get("title") and d.get("situation")):
            check.err(did, "needs title and situation")
        if not any(line["speaker"] == "me" for line in d["lines"]):
            check.err(did, "no 'me' line")
        for n, line in enumerate(d["lines"]):
            where = f"{did} line {n + 1}"
            if line["speaker"] not in ("me", "other"):
                check.err(where, f"bad speaker {line['speaker']!r}")
            elif "item" in line:
                if line["item"] not in mylingo_items:
                    check.err(where, f"unknown item {line['item']}")
            elif line["speaker"] == "me":
                check.check_sentence(where, line, need_id=False)
            elif not (line.get("en") and line.get("ko")):
                check.err(where, "other line needs en and ko")

    for e in check.errors:
        print("ERROR", e)
    if check.errors:
        return 1
    print(f"ok: content/trip/en.json, {len(unit['dialogues'])} dialogues")
    return 0


if __name__ == "__main__":
    sys.exit(main())
