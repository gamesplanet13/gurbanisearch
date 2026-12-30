#!/usr/bin/env python3
"""Bundle Shabad OS public-domain primary text and ordered Bani readings for Android."""
import argparse
import gzip
import hashlib
import json
from collections import defaultdict
from pathlib import Path

from export_shabados_offline import path_for, read_toml
from primary_text_edition import apply, EDITION

SOURCES = {
    "SGGS": ("G", "Sri Guru Granth Sahib Ji"),
    "SDGR": ("D", "Sri Dasam Granth"),
    "VBGJ": ("B", "Bhai Gurdas Ji Vaaran"),
    "KSBG": ("B", "Bhai Gurdas Ji Kabit Savaiye"),
    "GJNL": ("N", "Bhai Nand Lal Ji"),
    "GZNL": ("N", "Bhai Nand Lal Ji"),
    "JBNL": ("N", "Bhai Nand Lal Ji"),
    "ZNNL": ("N", "Bhai Nand Lal Ji"),
    "ARDS": ("P", "Ardas"),
    "SRBL": ("L", "Sri Sarbloh Granth (excerpt)"),
}
ATTRIBUTION = "Shabad OS Database · Public Domain Mark · https://github.com/shabados/shabados/blob/main/database/README.md#gurbani-and-panthic-compositions"


def save(root, filename, data):
    path = root / filename
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def export(collections, root):
    legacy = {}
    legacy_root = Path(__file__).resolve().parent.parent / "data" / "offline-arth"
    if (legacy_root / "manifest.json").exists():
        manifest = json.loads((legacy_root / "manifest.json").read_text(encoding="utf-8"))
        for part in manifest["parts"]:
            payload = (legacy_root / part["path"]).read_bytes()
            if hashlib.sha256(payload).hexdigest() != part["sha256"]:
                raise ValueError(f"Invalid Arth pack checksum: {part['path']}")
            rows = json.loads(gzip.decompress(payload))
            if len(rows) != part["rows"]:
                raise ValueError(f"Invalid Arth pack length: {part['path']}")
            for row in rows:
                if row["verseId"] in legacy:
                    raise ValueError("Duplicate legacy Arth verse ID")
                legacy[row["verseId"]] = row

    def add_legacy_arth(row, identifier):
        entry = legacy.get(identifier)
        if entry and row["verse"]["unicode"] == entry["text"]:
            row.setdefault("translation", {}).update(entry["translation"])
            row.setdefault("arthSources", {}).update(entry["sources"])

    def load(kind, identifier):
        return read_toml(path_for(collections, kind, identifier))

    sources = defaultdict(int)
    chunk_counts = defaultdict(int)
    search = defaultdict(list)
    angs = defaultdict(list)
    locations = {}
    compositions = {}
    source_rows = {}
    bani_files = sorted((collections / "banis").glob("*.toml"))
    bani_ids = {identifier for path in bani_files for section in read_toml(path)["sections"]
                for identifier in section["lines"]}
    known_sources = {p.stem for p in (collections / "sources").glob("*.toml")}
    if known_sources != SOURCES.keys():
        raise ValueError(f"Source mapping differs from upstream: {known_sources ^ SOURCES.keys()}")

    def primary(identifier):
        line = load("lines", identifier)
        return next(entry for entry in line["content"] if entry["type"] == "primary" and entry.get("lang", "pa") != "en")

    def add_historical_arth(row, identifier):
        # Original Faridkot Teeka (published 1905–1906), not modern commentary.
        for entry in load("lines", identifier)["content"]:
            if entry["type"] == "translation" and entry.get("language") == "pa" and "NKFT" in entry.get("assets", []) and isinstance(entry.get("data"), str) and entry["data"].strip():
                row["translation"] = {"punjabi": entry["data"]}
                row["arthSources"] = {"punjabi": "Faridkot Wala Teeka · Shabad OS"}
                break

    for identifier, default in SOURCES.items():
        source, title = default
        pending = []

        def flush():
            if not pending:
                return
            chunk_counts[source] += 1
            part = f"{source}/{chunk_counts[source]}.json"
            key = "bundled:" + part
            save(root, part, {"source": source, "title": title, "lines": pending})
            for index, row in enumerate(pending):
                search[source].append([row["verse"]["unicode"], key, index])
                locations[row["shabadId"]] = part
            pending.clear()

        for section_id in load("sources", identifier)["sections"]:
            section = load("sections", section_id)
            for group_id in section.get("lineGroups", []):
                composition = load("line-groups", group_id)
                classification = ("S", "Bhai Gurdas Singh Ji Vaaran") if (
                    identifier == "VBGJ" and composition.get("author") == "BGSJ"
                ) else default
                if classification != (source, title):
                    flush()
                    source, title = classification
                group = []
                for line_id in composition.get("lines", []):
                    content = primary(line_id)
                    text = content["data"]
                    if not isinstance(text, str) or not text.strip():
                        raise ValueError(f"Missing primary text: {line_id}")
                    row = {"verse": {"unicode": text}, "verseId": line_id, "shabadId": group_id,
                           "source": {"name": title, "sourceId": source}}
                    add_historical_arth(row, line_id)
                    add_legacy_arth(row, line_id)
                    apply(row)
                    if isinstance(content.get("page"), int):
                        row["pageNo"] = content["page"]
                    if line_id in bani_ids:
                        source_rows[line_id] = row
                    group.append(row)
                sources[source] += len(group)
                if source == "G":
                    for row in group:
                        number = row.get("pageNo")
                        if not number:
                            raise ValueError(f"Missing Ang for {row['verseId']}")
                        angs[number].append(row)
                    continue
                if len(pending) + len(group) > 1000:
                    flush()
                pending.extend(group)
        flush()

    if list(sorted(angs)) != list(range(1, 1431)):
        raise ValueError("SGGS must include Angs 1 through 1430")
    for start in range(1, 1431, 20):
        part = f"G/{start}.json"
        pages = {}
        for number in range(start, min(start + 20, 1431)):
            pages[number] = angs[number]
            for index, row in enumerate(angs[number]):
                search["G"].append([row["verse"]["unicode"], number, index])
                locations.setdefault(row["shabadId"], number)
        save(root, part, pages)
    for source, records in search.items():
        save(root, f"search/{source}.json", records)
    for path in bani_files:
        doc = read_toml(path)
        rows, sections = [], []
        for section in doc["sections"]:
            sections.append(len(rows))
            for line_id in section["lines"]:
                row = source_rows.get(line_id)
                if row is None:
                    row = {"verse": {"unicode": primary(line_id)["data"]}, "verseId": line_id}
                    add_historical_arth(row, line_id)
                    add_legacy_arth(row, line_id)
                    apply(row)
                rows.append(row)
        if not rows:
            raise ValueError(f"Empty reading: {path.stem}")
        compositions[path.stem] = doc["name"]
        save(root, f"banis/{path.stem}.json", {"verses": rows, "sections": sections})
    save(root, "shabads.json", locations)
    save(root, "index.json", {"attribution": ATTRIBUTION, "pages": 1430, "textEdition": EDITION, "sources": sources,
                              "banis": compositions, "arthAttribution": "Faridkot Wala Teeka (historical commentary) · Shabad OS Database; user-supplied gurbani-searcher SQLite (2015) English Arth"})
    print(f"{dict(sources)}, {len(compositions)} Banis, 1430 Angs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("collections", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    export(args.collections, args.output)
