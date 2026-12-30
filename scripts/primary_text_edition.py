"""Shared, reversible reading edition; no speculative substitutions."""
import json, re, unicodedata
from pathlib import Path

EDITION = 'user-reference-vaar41-pauri2-20261230'
JS = Path(__file__).resolve().parent.parent / 'gurbani-text-edition.js'
CORRECTIONS = json.loads(JS.read_text(encoding='utf-8').split('/* EDITION_DATA_BEGIN */',1)[1].split('/* EDITION_DATA_END */',1)[0])
BY_ID = {item['id']:item for item in CORRECTIONS}

def plain(value):
    return ' '.join(re.sub(r'[;,.](?=\s|$)', '', value).split())

def key(value):
    return ''.join(unicodedata.normalize('NFC', plain(value)).split())

def apply(row):
    original = row['verse']['unicode']
    match = BY_ID.get(row.get('verseId'))
    if match:
        if row.get('shabadId') not in (None, match['group']) or key(original)!=key(match['before']):
            raise ValueError(f'Upstream wording changed for {match["id"]}; review before building')
        row['originalVerse'] = original
        row['verse']['unicode'] = match['after']
        row['textEdition'] = EDITION
        # Retain source wording in metadata; do not label old-wording arth as verified for the new variant.
        for field in ('translation','translations','transliteration','transliterations','arthSources'):
            row.pop(field,None)
    else:
        row['verse']['unicode'] = plain(original)
    return row
