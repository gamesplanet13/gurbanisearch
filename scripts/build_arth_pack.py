#!/usr/bin/env python3
"""Build an offline Arth pack from a rights-cleared local Shabad OS collection."""
import argparse
import json
import tomllib
from pathlib import Path
from collections import Counter

LANG = {"pa": "punjabi", "en": "english", "hi": "hindi"}

def build(collections, assets):
    names = {}
    for asset in assets:
        doc = tomllib.loads((collections / "assets" / (asset + ".toml")).read_text())
        names[asset] = doc["name"].get("en", asset)
    rows, counts = [], Counter()
    for p in sorted((collections / "lines").rglob("*.toml")):
        doc = tomllib.loads(p.read_text())
        entries = doc["content"]
        primary = next((x["data"] for x in entries if x["type"] == "primary" and x.get("lang", "pa") != "en"), None)
        if not isinstance(primary, str):
            continue
        translations, sources = {}, {}
        for asset in assets:
            for entry in entries:
                lang = LANG.get(entry.get("language", entry.get("lang")))
                value = entry.get("data")
                if entry["type"] == "translation" and asset in entry.get("assets", []) and lang and lang not in translations and isinstance(value, str) and value.strip():
                    translations[lang] = value
                    sources[lang] = names[asset]
        if translations:
            rows.append({"verseId": p.stem, "text": primary, "translation": translations, "sources": sources})
            counts.update(translations.keys())
    return {"schema": "gurbani-arth-v1", "citation": "Shabad OS Database · " + "; ".join(names.values()), "rows": rows, "coverage": dict(counts)}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("collections", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--assets", required=True, help="Comma-separated source codes in priority order; use only sources you have rights to copy")
    args = parser.parse_args()
    result = build(args.collections, list(dict.fromkeys(args.assets.split(","))))
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(result["rows"]), result["coverage"])
