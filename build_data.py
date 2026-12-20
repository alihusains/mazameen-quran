#!/usr/bin/env python3
"""Build quran-index/data.js from the published Google Sheets tabs.

Sources (published to the web):
  1. Subject index workbook
     - tab "1 A TO 10 A SUBJECT INDEX"  -> categories (gid 554795549)
     - tab "01 A   TO   10 A  "          -> category -> ayah references (gid 5690688)
  2. quran_final workbook
     - tab "quran_final"                 -> all 6236 ayahs + metadata (gid 2131119585)

The items tab is messy (scraped from a printed index): category headings are
sparse, a couple of headings come after some rows, one heading is missing its
opening bracket, and a few translation rows have junk in the Surah/Ayat columns.
We therefore:
  * detect category headings by matching normalised Gujarati text against tab 1,
  * read "+ayah" references only from Subject cells shaped like
    "5-સુરએ માએદાહ આ.૧૦૭" or "6-સુરએ અનઆમ આ.૨૨ થી આ.૨૪",
  * expand ranges and join every (sura, ayat) with quran_final.

Run:  python3 quran-index/build_data.py
"""
from __future__ import annotations

import csv
import io
import json
import re
import sys
import unicodedata
import urllib.request
from collections import OrderedDict
from datetime import datetime, timezone
from pathlib import Path

PUB_INDEX = "2PACX-1vRoG1Nfp-xrtjFwzjDNSE3tO1ptYfdF5kiegG_MU0vpzgUSWKkYGQNuUj9278D8Uw"
PUB_QURAN = "2PACX-1vToo7ATPwqgNlkW6Y3ZFFhYbl9bHZggctFNN46zpPC2YBbBDG04yE3LcRJOa02cRfVyYHUwgvtBhbW8"

GID_CATEGORIES = "554795549"   # tab: 1 A TO 10 A SUBJECT INDEX
GID_ITEMS = "5690688"          # tab: 01 A   TO   10 A
GID_QURAN = "2131119585"       # tab: quran_final

SOURCE = {
    "index": {
        "id": PUB_INDEX,
        "gids": {"categories": GID_CATEGORIES, "items": GID_ITEMS},
    },
    "quran": {"id": PUB_QURAN, "gid": GID_QURAN},
}

GU_DIGITS = str.maketrans("૦૧૨૩૪૫૬૭૮૯", "0123456789")
REF_RE = re.compile(
    r"^\s*(\d+)\s*-\s*.*?આ\.\s*([૦-૯]+)(?:\s*થી\s*આ\.\s*([૦-૯]+))?"
)
HEAD_RE = re.compile(r"^\(?([૦-૯0-9]+)\)")


def fetch_csv(pub_id: str, gid: str) -> list[list[str]]:
    url = (
        f"https://docs.google.com/spreadsheets/d/e/{pub_id}/pub"
        f"?gid={gid}&single=true&output=csv"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "quran-index-builder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw = resp.read()
    text = raw.decode("utf-8-sig")
    return list(csv.reader(io.StringIO(text)))


def gu_int(s: str) -> int:
    return int(s.strip().translate(GU_DIGITS))


def norm_guj(s: str) -> str:
    s = unicodedata.normalize("NFC", s or "")
    return re.sub(r"[^\u0A80-\u0AFF]", "", s)


def clean_cell(s: str) -> str:
    return (s or "").strip()


def clean_label(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").replace("\u00a0", " ")).strip()


def parse_model(
    cat_rows: list[list[str]],
    item_rows: list[list[str]],
    quran_rows: list[list[str]],
) -> dict:
    # ---------- meta + categories (tab 1) ----------
    title = "મઝામીને કુરઆન"
    subtitle = "કુરઆની આયતોનું વિષયવાર વર્ગીકરણ"
    section_full = "વિષય: 'અ' થી શરૂ થતા શબ્દો"
    section = "'અ' થી શરૂ થતા શબ્દો"

    categories: list[dict] = []
    for row in cat_rows:
        cells = (row + ["", "", "", ""])[:4]
        c1 = clean_label(cells[1])
        if not c1:
            continue
        if c1.startswith("મઝામીને"):
            if " (" in c1:
                title = c1.split(" (", 1)[0].strip()
                subtitle = c1.split(" (", 1)[1].lstrip("(").rstrip(")").strip()
            else:
                title = c1
            continue
        if c1.startswith("વિષય:"):
            section_full = c1
            section = c1.split(":", 1)[1].strip()
            continue
        m = HEAD_RE.match(c1)
        if not m or not c1.endswith(":"):
            continue
        ord_no = gu_int(m.group(1))
        full_title = c1
        short = re.sub(r"^\(?[૦-૯0-9]+\)\s*", "", full_title)
        short = re.sub(r"\s*:\s*$", "", short).strip()
        page_raw = clean_cell(cells[2]) if len(cells) > 2 else ""
        page_digits = re.sub(r"[^0-9૦-૯]", "", page_raw)
        page = gu_int(page_digits) if page_digits else None
        categories.append(
            {
                "id": len(categories) + 1,
                "ord": ord_no,
                "fullTitle": full_title,
                "title": short,
                "page": page,
                "groups": [],
            }
        )

    if len(categories) != 10:
        print(f"warning: expected 10 categories, found {len(categories)}", file=sys.stderr)
    if not categories:
        raise SystemExit("No categories parsed from the categories tab.")

    # ---------- items (tab 2): category groups + references ----------
    heading_map = {norm_guj(c["fullTitle"]): i for i, c in enumerate(categories)}
    cur: int | None = None
    for row in item_rows:
        cells = (row + ["", "", "", ""])[:4]
        subject = clean_cell(cells[0])
        if not subject:
            continue
        ns = norm_guj(subject)
        if ns and ns in heading_map:
            cur = heading_map[ns]
            continue
        m = REF_RE.match(subject)
        if not m:
            continue
        if cur is None:
            raise ValueError(f"Reference before any category heading: {subject!r}")
        sura = int(m.group(1))
        a_from = gu_int(m.group(2))
        a_to = gu_int(m.group(3)) if m.group(3) else a_from
        if not (1 <= sura <= 114) or a_from < 1 or a_to < a_from:
            raise ValueError(f"Bad reference: {subject!r}")
        categories[cur]["groups"].append(
            {"sura": sura, "from": a_from, "to": a_to, "label": clean_label(subject)}
        )

    needed: set[tuple[int, int]] = set()
    for cat in categories:
        for g in cat["groups"]:
            g["ayats"] = [f"{g['sura']}:{a}" for a in range(g["from"], g["to"] + 1)]
            for a in range(g["from"], g["to"] + 1):
                needed.add((g["sura"], a))

    # ---------- quran_final (tab 3) ----------
    quran_nonempty = [r for r in quran_rows if any((c or "").strip() for c in r)]
    if not quran_nonempty:
        raise ValueError("quran_final tab is empty")
    header = [clean_cell(c) for c in quran_nonempty[0]]
    col = {name: i for i, name in enumerate(header)}
    required = [
        "sura_id", "ayat_no", "ayat_ar", "ayat_guj", "transliteration",
        "ayat_notes", "ayat_search", "sura_name_guj", "sura_name_ar",
        "ayat_sajda", "juz_no", "ruku_no", "page_no", "sura_type",
        "sura_ayat", "surawise_audio", "video", "juz_audio_1", "juz_audio_2",
    ]
    missing_cols = [c for c in required if c not in col]
    if missing_cols:
        raise ValueError(f"quran_final missing columns: {missing_cols}")

    def cell(row: list[str], name: str) -> str:
        i = col[name]
        return clean_cell(row[i]) if i < len(row) else ""

    ayats: dict[str, dict] = {}
    for row in quran_nonempty[1:]:
        if not any((c or "").strip() for c in row):
            continue
        try:
            sura = int(cell(row, "sura_id"))
            no = int(cell(row, "ayat_no"))
        except ValueError:
            continue
        if (sura, no) not in needed:
            continue
        audio = OrderedDict()
        for key, colname in (("surah", "surawise_audio"), ("juz1", "juz_audio_1"), ("juz2", "juz_audio_2")):
            v = cell(row, colname)
            if v:
                audio[key] = v
        entry = OrderedDict(
            [
                ("sura", sura),
                ("ayat", no),
                ("ar", cell(row, "ayat_ar")),
                ("guj", cell(row, "ayat_guj")),
                ("tl", cell(row, "transliteration")),
                ("notes", cell(row, "ayat_notes")),
                ("searchAr", cell(row, "ayat_search")),
                ("suraGuj", cell(row, "sura_name_guj")),
                ("suraAr", cell(row, "sura_name_ar")),
                ("sajda", int(cell(row, "ayat_sajda") or "0")),
                ("juz", int(cell(row, "juz_no") or "0")),
                ("ruku", int(cell(row, "ruku_no") or "0")),
                ("page", int(cell(row, "page_no") or "0")),
                ("type", cell(row, "sura_type")),
                ("suraAyat", int(cell(row, "sura_ayat") or "0")),
            ]
        )
        if audio:
            entry["audio"] = audio
        ayats[f"{sura}:{no}"] = entry

    missing_refs = sorted(f"{su}:{a}" for su, a in needed if f"{su}:{a}" not in ayats)
    if missing_refs:
        raise ValueError(f"{len(missing_refs)} references missing from quran_final: {missing_refs[:20]}")

    # per-category stats
    total_refs = total_ayats = 0
    for cat in categories:
        for g in cat["groups"]:
            for k in g["ayats"]:
                if k not in ayats:
                    raise ValueError(f"Missing ayat {k}")
        cat["refCount"] = len(cat["groups"])
        cat["ayatCount"] = sum(len(g["ayats"]) for g in cat["groups"])
        cat["surahCount"] = len({g["sura"] for g in cat["groups"]})
        total_refs += cat["refCount"]
        total_ayats += cat["ayatCount"]

    # keep a natural ordering of ayats (by sura/ayah)
    ordered_ayats = OrderedDict()
    for su, no in sorted(needed, key=lambda x: (x[0], x[1])):
        ordered_ayats[f"{su}:{no}"] = ayats[f"{su}:{no}"]

    all_suras = {v["sura"] for v in ordered_ayats.values()}
    model = OrderedDict(
        [
            (
                "meta",
                OrderedDict(
                    [
                        ("title", title),
                        ("subtitle", subtitle),
                        ("section", section),
                        ("sectionFull", section_full),
                        ("builtAt", datetime.now(timezone.utc).isoformat(timespec="seconds")),
                        (
                            "counts",
                            OrderedDict(
                                [
                                    ("categories", len(categories)),
                                    ("refs", total_refs),
                                    ("ayats", total_ayats),
                                    ("uniqueAyats", len(ordered_ayats)),
                                    ("surahs", len(all_suras)),
                                ]
                            ),
                        ),
                        ("source", SOURCE),
                    ]
                ),
            ),
            ("categories", categories),
            ("ayats", ordered_ayats),
        ]
    )
    return model


def main() -> None:
    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "data.js"
    print("Fetching categories tab…", flush=True)
    cat_rows = fetch_csv(PUB_INDEX, GID_CATEGORIES)
    print("Fetching items tab…", flush=True)
    item_rows = fetch_csv(PUB_INDEX, GID_ITEMS)
    print("Fetching quran_final tab…", flush=True)
    quran_rows = fetch_csv(PUB_QURAN, GID_QURAN)

    model = parse_model(cat_rows, item_rows, quran_rows)
    meta = model["meta"]
    counts = meta["counts"]
    payload = (
        "/* Generated by build_data.py — do not edit by hand. */\n"
        "window.QURAN_INDEX = "
        + json.dumps(model, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    out_path.write_text(payload, encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")
    print(
        f"{counts['categories']} categories · {counts['refs']} refs · "
        f"{counts['ayats']} ayats ({counts['uniqueAyats']} unique) · {counts['surahs']} surahs"
    )
    for c in model["categories"]:
        print(f"  {c['id']:>2}. p.{c['page']}: {c['refCount']:>2} refs, {c['ayatCount']:>2} ayats, {c['surahCount']:>2} surahs — {c['title']}")


if __name__ == "__main__":
    main()
