"""Fills and checks the trip conversations (content/trip/ja.json).

The trip scenes (airport, rental car, Airbnb) need lines Mylingo does not
have yet. They are written in Mylingo's own format (docs/레슨-형식.md) with
`kana`, and this script uses Mylingo's own tools from vendor/mylingo, so the
한글 발음 follows exactly the same rules as the app:

  - `tts`  <- kana without spaces
  - `pron` <- tools/kana2hangul.py (unless `pron_manual`)
  - every text checked with tools/validate_content.py's rules
  - every `item` a line points to must exist here or in Mylingo

usage: python scripts/build-trip.py        (rewrites content/trip/ja.json if needed)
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
from build_content import fill_text  # noqa: E402
from validate_content import Checker  # noqa: E402

TRIP = ROOT / "content" / "trip" / "ja.json"


def main() -> int:
    branches = ROOT / "content" / "branches" / "ja.json"

    def fill_branches(value):
        if isinstance(value, list):
            for node in value:
                fill_branches(node)
        elif isinstance(value, dict):
            if "kana" in value:
                fill_text(value, force=True)
            else:
                for node in value.values():
                    fill_branches(node)

    routes = json.loads(branches.read_text(encoding="utf-8"))
    fill_branches(routes)
    branches.write_text(json.dumps(routes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    before = TRIP.read_text(encoding="utf-8")
    unit = json.loads(before)

    for item in unit["items"]:
        fill_text(item, force=True)
    for d in unit["dialogues"]:
        for line in d["lines"]:
            if "item" not in line:
                fill_text(line, force=True)

    mylingo_ids = set()
    for f in (ROOT / "vendor" / "mylingo" / "content" / "ja").glob("unit*.json"):
        mylingo_ids |= {i["id"] for i in json.loads(f.read_text(encoding="utf-8"))["items"]}

    check = Checker()
    own_ids = set()
    for item in unit["items"]:
        where = f"item {item['id']}"
        if item["id"] in own_ids or item["id"] in mylingo_ids:
            check.err(where, "duplicate id")
        own_ids.add(item["id"])
        check.check_text(where, item)
    dialogue_ids = set()
    for d in unit["dialogues"]:
        if d["id"] in dialogue_ids:
            check.err(d["id"], "duplicate dialogue id")
        dialogue_ids.add(d["id"])
        if not any(line["speaker"] == "me" for line in d["lines"]):
            check.err(d["id"], "no 'me' line")
        for n, line in enumerate(d["lines"]):
            where = f"{d['id']} line {n + 1}"
            if line["speaker"] not in ("me", "other"):
                check.err(where, f"bad speaker {line['speaker']!r}")
            if "item" in line:
                if line["item"] not in own_ids | mylingo_ids:
                    check.err(where, f"unknown item {line['item']}")
            else:
                check.check_text(where, line)

    for e in check.errors:
        print("ERROR", e)
    if check.errors:
        return 1

    after = json.dumps(unit, ensure_ascii=False, indent=2) + "\n"
    if after != before:
        TRIP.write_text(after, encoding="utf-8")
        print("updated   content/trip/ja.json")
    else:
        print("unchanged content/trip/ja.json")
    print(f"ok: {len(unit['items'])} items, {len(unit['dialogues'])} dialogues")
    return 0


if __name__ == "__main__":
    sys.exit(main())
