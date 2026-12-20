# મઝામીને કુરઆન — વિષય સૂચિ

A standalone, static topic index for **મઝામીને કુરઆન** (Quran verses grouped by subject).
Pick a topic to read each ayah with its Arabic text, Gujarati translation, transliteration,
and metadata (surah, juz, ruku, page, Makki/Madani, audio links, notes).

## Live page

GitHub Pages: <https://alihusains.github.io/mazameen-quran/>

## Run locally

```bash
cd quran-index
python3 -m http.server 8765
# open http://127.0.0.1:8765/
```

The page is fully static: `index.html`, `styles.css`, `app.js`, `data.js`, and `fonts/`.
No build step or server is needed to view it.

## Rebuild data

```bash
python3 build_data.py
```

`build_data.py` fetches the published Google Sheets tabs (categories, subject items, and
`quran_final`), expands ayah ranges, joins on `(sura_id, ayat_no)`, and rewrites `data.js`.

- Categories tab: `1 A TO 10 A SUBJECT INDEX` (gid `554795549`)
- Items tab: `01 A   TO   10 A  ` (gid `5690688`)
- Quran tab: `quran_final` (gid `2131119585`)

Current data: 10 categories · 153 references · 200 ayah occurrences (196 unique) · 56 surahs.

## Fonts

- **Noto Serif Gujarati / Noto Sans Gujarati** — Google Fonts, SIL Open Font License 1.1
- **GujDua** (`fonts/guj_dua.ttf`) — custom legacy Gujarati transliteration font,
  from <https://alihusains.github.io/dnaq/> (CDN: `alihusains/custom-fonts-gujarati`)
- **AlQalamQuranMajeed2** (`fonts/AlQalamQuranMajeed2.woff2`) — Quranic Arabic font,
  from <https://alihusains.github.io/dnaq/>

Transliteration text is stored in legacy-font encoding and is rendered with `GujDua`.

## Features

- Index of 10 topics with page number, ayah/surah/reference counts, and reference chips
- Topic view with Arabic ayah, transliteration, Gujarati translation, metadata chips,
  collapsible notes and audio players where available
- Instant search across topic titles, surah names, references, Arabic, and Gujarati translation
- Per-topic filter with shareable `#/category/N?q=...` links
- Keyboard shortcut: `/` focuses search, `Esc` clears it
- Responsive layout, reduced-motion support, print styles
