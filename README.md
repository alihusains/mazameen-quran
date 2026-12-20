# મઝામીને કુરઆન — વિષય સૂચિ

Static topic index for **મઝામીને કુરઆન** (Quran verses grouped by subject).

Browse flow: **અક્ષર (letter) → વિષય (subject) → આયતો (ayah items)**.  
Each ayah shows Arabic text, Gujarati transliteration, Gujarati translation, and metadata (surah, ayah, juz, ruku, page, Makki/Madani, notes/audio when present).

## Live page

GitHub Pages: <https://alihusains.github.io/mazameen-quran/>

## Data

- Source: 91 `.xlsx` workbooks from the Mazameen-e-Quran Google Drive archive (23 letter folders, topics 1–1304; 230–329 missing in the source archive).
- Ayah text/metadata joined from `quran_final` on `(surah_no, ayah_no)`.
- Built output: **23 letters, 1,204 topics, 11,384 ayah references** (5,077 unique ayahs).

### Database

`mazameen.db` (SQLite) is the canonical dataset:

- `categories` — nested categories (`kind='letter'` root, `kind='topic'` child) with `parent_id`.
- `items` — ayah references per topic with Arabic, Gujarati, transliteration, and Quran metadata.

### Static app

The GitHub Pages app reads `data.js` (exported from the same dataset). No backend required.

## Run locally

```bash
cd quran-index
python3 -m http.server 8766
# open http://127.0.0.1:8766/
```

## Rebuild

The full build was produced by extracting the Drive `.xlsx` archive and joining `quran_final`.  
Rebuild scripts/artifacts used during extraction are in the build workspace (`extract_all.py`, `build_db.py`) and can regenerate `mazameen.db` + `data.js` from the downloaded source files.

## Notes

- 3 topics have no parseable ayah reference in the source sheets (source rows are out-of-range/typo): 486, 644, 1051.
- Topic range 230–329 is absent from the source Drive archive.
- Transliteration uses the legacy `GujDua` font encoding (bundled in `fonts/`).
