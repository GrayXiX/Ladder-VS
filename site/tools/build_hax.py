#!/usr/bin/env python3
"""Build site/data/hax.json from research/scaling/01-hax-index.md.

One source of truth: the index is written as markdown, and the site reads the
same text. Only Parts B (the wiki index) and D (the grain's hax) are taken.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "research" / "scaling" / "01-hax-index.md"
OUT = ROOT / "site" / "data" / "hax.json"


def clean(text: str) -> str:
    text = text.replace("**", "")
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text.strip()


def split_item(line: str):
    body = line[2:].strip()
    if body.startswith("**"):
        m = re.match(r"\*\*(.+?)\.?\*\*\.?\s*(.*)", body)
        if m:
            return clean(m.group(1)).rstrip("."), clean(m.group(2))
    if " - " in body:
        name, definition = body.split(" - ", 1)
        return clean(name), clean(definition)
    return clean(body), ""


def main() -> None:
    groups = []
    part = ""
    group = None
    in_list = False
    for raw in SRC.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        if line.startswith("## "):
            part = clean(line[3:])
            group = None
            in_list = part.startswith("Part B") or part.startswith("Part D")
            continue
        if line.startswith("### "):
            if in_list:
                group = {"part": part, "group": clean(line[4:]), "items": []}
                groups.append(group)
            continue
        if in_list and line.startswith("- ") and group is not None:
            name, definition = split_item(line)
            if name:
                group["items"].append({"name": name, "definition": definition})
        elif in_list and group and group["items"] and line.startswith("  ") and line.strip():
            # A wrapped continuation of the previous entry.
            group["items"][-1]["definition"] += " " + clean(line)
    data = {
        "title": "The Hax Index",
        "source": "research/scaling/01-hax-index.md",
        "groups": [g for g in groups if g["items"]],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    total = sum(len(g["items"]) for g in data["groups"])
    print(f"wrote {OUT.relative_to(ROOT)}: {len(data['groups'])} groups, {total} entries")


if __name__ == "__main__":
    main()
