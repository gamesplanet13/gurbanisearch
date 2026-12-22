# Offline Arth

The primary text is still bundled from the pinned Shabad OS collections. The Android/Windows corpus builder additionally embeds Punjabi historical Faridkot Wala Teeka (original 1905–1906 publication) where an exact verse ID has an NKFT translation. Attribution: [Shabad OS database](https://github.com/shabados/shabados/blob/main/database/README.md), [Sikh Encyclopedia — Faridkot Tika](https://www.thesikhencyclopedia.com/sri-guru-granth-sahib-and-guru-gobind-singhs-bani/faridkot-tika/).

The Arth display switches remain off by default. Imported packs are saved in IndexedDB on the device, matched by both verse ID and original Gurbani text, and read offline before network fallback. The same import works for the Controller and the Searcher. It merges language fields with previous imports; no upload is made. It does not machine-translate missing verses.

## Coverage audit (upstream collection)
Counts are unique verse IDs with a nonempty translation, not claims of verification or redistribution permission. Hindi is not present in this snapshot. Some SGGS headers/pankti subdivisions have no separate historical commentary.

| Source | Unique verse IDs | Punjabi | English |
|---|---:|---:|---:|
| SGGS | 60,555 | 60,493 | 60,555 |
| Dasam Granth | 67,758 | 67,720 | 33,704 |
| Bhai Gurdas Ji Vaaran | 7,585 | 6,452 | 6,832 |
| Kabit Savaiye | 2,761 | 2,753 | 2,759 |
| Bhai Nand Lal (four collections) | 2,510 | 2,484 | 2,507 |
| Ardas (source) | 17 | 0 | 17 |
| Sarbloh Granth excerpt | 78 | 0 | 62 |

The bundled NKFT source covers 55,369 SGGS verse IDs. Other modern translations are not automatically redistributed without source permission. BaniDB is subject to its own terms. Missing translations remain missing.

## Importing more Arth

Obtain permission for the specific source assets before distributing a pack. Using the same Shabad OS collections as the primary corpus:

```sh
python scripts/build_arth_pack.py /path/to/collections arth.json --assets NKFT
```

For authorised additional sources, provide their comma-separated asset codes in preference order. The tool supports Punjabi, Hindi and English, preserves source names, and reports coverage. Only use packs you trust, with the same canonical verse IDs.

Open Controller/Searcher → Offline Library → Import offline Arth database, and choose the JSON file. Turn on the desired Arth language. On devices with a bundled historical translation, the imported language takes precedence.
