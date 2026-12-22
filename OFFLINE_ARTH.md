# Offline Arth
The original user-uploaded archive `gurbani-searcher-master.zip` (2015) contains
`resources/gurbani.db`, a 96,154-row SQLite database. Its Cargo package metadata
declares MIT and identifies Gulshan Singh / gsingh93/libgurbani; the archive does
not contain a separate translation-specific licence or identify the underlying
translation authors. This is a user-supplied source, not a newly scraped BaniDB
database. Do not assume that its package licence clears every underlying work or
that non-commercial use automatically authorises redistribution.

The supplied database has 93,555 non-empty English translation rows and no
separate Punjabi or Hindi meaning columns. Only 66,459 canonical verse IDs
were matched by the conservative converter. It checks source, SGGS Ang where
applicable, decoded original Gurbani text, and uniqueness of the English meaning.
Unmatched/ambiguous text is left untranslated. See `data/offline-arth/manifest.json`
for SHA-256, counts and source attribution.

## Reproduce the legacy import from an authorised local copy
```sh
python scripts/import_legacy_arth.py gurbani.db data/bundled-gurbani english-arth.json
```
The native corpus build also includes the historical Punjabi Faridkot Teeka
(55,369 SGGS verse IDs) via Shabad OS. The English pack is installed automatically
as part of the native bundled corpus. On the web, select **Offline Library →
Install existing English Arth** once. It validates chunk checksums and persists
the imported data on the device. Both the manual and built-in packs match verse IDs
and canonical text. All Arth switches remain off by default.

For further source assets from an authorised Shabad OS collection, run:
```sh
python scripts/build_arth_pack.py /path/to/collections arth.json --assets NKFT
```
The tool supports Punjabi, Hindi and English, preserves attribution and reports
coverage. Use only datasets with appropriate permission. BaniDB has its own
terms: https://www.banidb.com/tos/. Do not fabricate missing Arth.
