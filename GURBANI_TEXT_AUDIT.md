# Gurbani reading edition — 2026-12-30

Base corpus: Shabad OS, pinned to d0f2ef368aed7337adb7eecd116cb87733aeb2c5.
The user supplied screenshots of Vaar 41 Pauri 2 and Ang 941 and a legacy
reference database (gurbani-searcher-master.zip, resources/gurbani.db).

- Four explicit full-line variants in Vaar 41 Pauri 2 follow the user's
  screenshot, with original wording and verse identifiers retained.
- Plain reading removes editorial ASCII punctuation, not Gurmukhi signs or
  danda. No global word replacement. Unverified translations for changed
  readings are withheld rather than relabelled as verified.
- All 141,264 bundled search records and all 1,430 SGGS Angs are checked
  for internal consistency. The test checks both screenshot examples.
- The read-only cross-edition comparison is in data/gurbani-text-audit.json.
  It compares normalized whole lines and preserves multiplicity. Differences
  can reflect spellings, line segmentation, source coverage or real variants;
  they are a review queue, not proof of mistakes.
- SGGS: 57,238 normalized line matches, 3,317 current lines unmatched.
  Other sources have larger coverage/segmentation differences. Do not
  automatically replace them with legacy data or claim complete validation.
- The supplied legacy database itself is not redistributed by this change.
- Reproduce the comparison with scripts/audit_primary_text.py (see --help).
