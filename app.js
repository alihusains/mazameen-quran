/* મઝામીને કુરઆન — static topic index app (hash routed, no dependencies) */
(function () {
  "use strict";

  var model = window.QURAN_INDEX;
  var appEl = document.getElementById("app");
  if (!appEl) return;

  if (!model || !Array.isArray(model.categories) || !model.ayats || !model.meta) {
    appEl.innerHTML =
      '<div class="empty-state">' +
      '<div class="empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 7.5v6"/><path d="M12 16.8v.2"/><circle cx="12" cy="12" r="9"/></svg></div>' +
      '<h3 class="empty-title">ડેટા લોડ થઈ શક્યો નથી</h3>' +
      '<p class="empty-text"><span lang="en">data.js</span> મળ્યો નથી અથવા અધૂરો છે. ટર્મિનલમાં <span lang="en">python3 build_data.py</span> ચલાવીને ડેટા ફરી બનાવો.</p>' +
      "</div>";
    return;
  }

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */

  var GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";

  function toGu(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return GU_DIGITS.charAt(Number(d));
    });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function norm(value) {
    return String(value == null ? "" : value)
      .normalize("NFC")
      .toLowerCase()
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(query) {
    return norm(query).split(" ").filter(Boolean);
  }

  function matchesTokens(hay, tokens) {
    if (!tokens.length) return false;
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function typeGuj(type) {
    if (type === "Madani") return "મદની";
    if (type === "Makki") return "મક્કી";
    return type || "";
  }

  function buildHay(ayah) {
    return norm(
      [
        ayah.sura + ":" + ayah.ayat,
        toGu(ayah.sura) + ":" + toGu(ayah.ayat),
        "સૂરહ " + toGu(ayah.sura) + " આયત " + toGu(ayah.ayat),
        ayah.suraGuj,
        ayah.suraAr,
        ayah.type,
        typeGuj(ayah.type),
        ayah.ar,
        ayah.guj,
        ayah.notes,
      ].join(" \n ")
    );
  }

  function groupChip(group) {
    var sura = toGu(group.sura);
    if (group.from === group.to) return sura + ":" + toGu(group.from);
    return sura + ":" + toGu(group.from) + "–" + toGu(group.to);
  }

  function highlight(text, query) {
    var raw = (query || "").trim();
    if (!raw) return esc(text);
    var idx = text.toLowerCase().indexOf(raw.toLowerCase());
    if (idx === -1) return esc(text);
    return (
      esc(text.slice(0, idx)) +
      "<mark>" +
      esc(text.slice(idx, idx + raw.length)) +
      "</mark>" +
      esc(text.slice(idx + raw.length))
    );
  }

  function makeSnippet(ayah, query) {
    var tokens = (query || "").trim().split(/\s+/).filter(Boolean);
    var sources = [ayah.guj, ayah.ar, ayah.suraGuj];
    for (var s = 0; s < sources.length; s++) {
      var text = String(sources[s] || "").replace(/\s+/g, " ").trim();
      if (!text) continue;
      var lower = text.toLowerCase();
      for (var t = 0; t < tokens.length; t++) {
        var tok = tokens[t].toLowerCase();
        var idx = lower.indexOf(tok);
        if (idx === -1) continue;
        var start = Math.max(0, idx - 32);
        var end = Math.min(text.length, idx + tok.length + 68);
        var html =
          (start > 0 ? "… " : "") +
          esc(text.slice(start, idx)) +
          "<mark>" +
          esc(text.slice(idx, idx + tok.length)) +
          "</mark>" +
          esc(text.slice(idx + tok.length, end)) +
          (end < text.length ? " …" : "");
        if (s === 1) return '<span class="snippet-ar" lang="ar" dir="rtl">' + html + "</span>";
        return html;
      }
    }
    if (/[\u0600-\u06FF]/.test(query || "") && ayah.ar) {
      var ar = ayah.ar.replace(/\s+/g, " ").trim();
      return (
        '<span class="snippet-ar" lang="ar" dir="rtl">' +
        esc(ar.slice(0, 105)) +
        (ar.length > 105 ? " …" : "") +
        "</span>"
      );
    }
    var fallback = String(ayah.guj || ayah.ar || "").replace(/\s+/g, " ").trim();
    return esc(fallback.slice(0, 105)) + (fallback.length > 105 ? " …" : "");
  }

  /* ------------------------------------------------------------------ */
  /* inline art                                                          */
  /* ------------------------------------------------------------------ */

  var ICONS = {
    search:
      '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.4 4.4"/></svg>',
    searchPlain:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.4 4.4"/><path d="M8.2 11h5.6" opacity=".55"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    arrowLeft:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
    arrowRight:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    page:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h7.2L18.5 7v13.5H7z"/><path d="M14.2 3.5V7h4.3"/><path d="M9.8 11.2h5.4M9.8 14.8h5.4"/></svg>',
    grid:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.3"/></svg>',
    volume:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>',
    sparkle:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.5 2.2c.55 5 2.35 7.35 7.3 7.9v.7c-4.95.55-6.75 2.9-7.3 7.9h-.7c-.55-5-2.35-7.35-7.3-7.9v-.7c4.95-.55 6.75-2.9 7.3-7.9z"/><path d="M19 14.6c.25 2.2 1.1 3.3 3.3 3.5v.35c-2.2.25-3.05 1.35-3.3 3.55h-.35c-.25-2.2-1.1-3.3-3.3-3.55v-.35c2.2-.2 3.05-1.3 3.3-3.5z" opacity=".8"/></svg>',
  };

  var ROSETTE_SVG =
    '<svg viewBox="0 0 400 400" fill="none" aria-hidden="true" focusable="false">' +
    '<circle cx="200" cy="200" r="184" stroke="#e7c98a" stroke-opacity=".28"/>' +
    '<circle cx="200" cy="200" r="160" stroke="#e2bf7d" stroke-opacity=".24" stroke-dasharray="2 8" stroke-linecap="round"/>' +
    '<g stroke="#e7c98a" stroke-opacity=".34">' +
    '<rect x="88" y="88" width="224" height="224" rx="6"/>' +
    '<rect x="88" y="88" width="224" height="224" rx="6" transform="rotate(45 200 200)"/>' +
    "</g>" +
    '<g stroke="#e7c98a" stroke-opacity=".2">' +
    '<rect x="124" y="124" width="152" height="152" rx="4" transform="rotate(22.5 200 200)"/>' +
    '<rect x="124" y="124" width="152" height="152" rx="4" transform="rotate(67.5 200 200)"/>' +
    "</g>" +
    '<circle cx="200" cy="200" r="102" fill="#0b3025" fill-opacity=".35" stroke="#e7c98a" stroke-opacity=".4"/>' +
    '<circle cx="200" cy="200" r="76" stroke="#e7c98a" stroke-opacity=".35"/>' +
    '<path d="M200 140 L214.5 185.5 L260 200 L214.5 214.5 L200 260 L185.5 214.5 L140 200 L185.5 185.5 Z" stroke="#f2d79f" stroke-opacity=".72"/>' +
    '<circle cx="200" cy="200" r="9" fill="#f2d79f" fill-opacity=".75"/>' +
    '<g fill="#f2d79f" fill-opacity=".55">' +
    '<circle cx="200" cy="34" r="3"/><circle cx="200" cy="366" r="3"/><circle cx="34" cy="200" r="3"/><circle cx="366" cy="200" r="3"/>' +
    "</g>" +
    "</svg>";

  function patternSvg(id, className) {
    return (
      '<svg class="' +
      className +
      '" aria-hidden="true" focusable="false">' +
      "<defs><pattern id=\"" +
      id +
      '\" width="56" height="56" patternUnits="userSpaceOnUse">' +
      '<path d="M28 2 L54 28 L28 54 L2 28 Z" fill="none" stroke="#f2d79f" stroke-width=".8"/>' +
      '<circle cx="28" cy="28" r="5" fill="none" stroke="#f2d79f" stroke-width="4"/>' +
      "</pattern></defs>" +
      '<rect width="100%" height="100%" fill="url(#' +
      id +
      ')"/>' +
      "</svg>"
    );
  }

  /* ------------------------------------------------------------------ */
  /* indexes built once from data.js                                     */
  /* ------------------------------------------------------------------ */

  var HAY = new Map();
  Object.keys(model.ayats).forEach(function (key) {
    HAY.set(key, buildHay(model.ayats[key]));
  });

  var CAT_ITEMS = new Map();
  model.categories.forEach(function (cat) {
    var items = [];
    (cat.groups || []).forEach(function (group) {
      (group.ayats || []).forEach(function (key) {
        var ayah = model.ayats[key];
        if (ayah) items.push({ key: key, a: ayah });
      });
    });
    CAT_ITEMS.set(cat.id, items);
  });

  /* ------------------------------------------------------------------ */
  /* state + routing                                                     */
  /* ------------------------------------------------------------------ */

  var state = {
    view: "index",
    indexQuery: "",
    detailQuery: "",
    currentCatId: null,
    detailItems: [],
    cameFromIndex: false,
  };
  var lastRoute = null;

  function parseHash() {
    var raw = String(location.hash || "").replace(/^#\/?/, "");
    var qi = raw.indexOf("?");
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var queryStr = qi >= 0 ? raw.slice(qi + 1) : "";
    var q = "";
    try {
      q = new URLSearchParams(queryStr).get("q") || "";
    } catch (err) {
      q = "";
    }
    var m = /^category\/(\d+)\/?$/.exec(path);
    if (m) return { view: "category", id: Number(m[1]), q: q };
    if (path === "" || path === "index") return { view: "index", q: q };
    return { view: "index", q: "" };
  }

  function handleRoute() {
    var route = parseHash();
    var prev = lastRoute;
    state.cameFromIndex = false;

    if (route.view === "category") {
      var cat = null;
      for (var i = 0; i < model.categories.length; i++) {
        if (model.categories[i].id === route.id) {
          cat = model.categories[i];
          break;
        }
      }
      if (!cat) {
        history.replaceState(null, "", "#/");
        renderIndex("", true);
        lastRoute = { view: "index" };
      } else {
        state.cameFromIndex = Boolean(prev && prev.view === "index");
        renderCategory(cat, route.q);
        lastRoute = { view: "category", id: cat.id };
      }
    } else {
      renderIndex(route.q, true);
      lastRoute = { view: "index" };
    }

    window.scrollTo(0, 0);
    var main = document.getElementById("main");
    if (main && prev) {
      try {
        main.focus({ preventScroll: true });
      } catch (err) {
        main.focus();
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* shared header / footer                                              */
  /* ------------------------------------------------------------------ */

  function updateHeader(cat) {
    var el = document.getElementById("headerAction");
    if (!el) return;
    if (cat) {
      el.innerHTML =
        '<a class="header-back" href="#/" data-back>' +
        ICONS.arrowLeft +
        "<span>બધા વિષયો</span></a>";
    } else {
      var counts = model.meta.counts || {};
      el.innerHTML =
        '<span class="header-note">' +
        toGu(counts.categories || model.categories.length) +
        " વિષયો · " +
        toGu(counts.ayats || 0) +
        " આયતો</span>";
    }
  }

  function initFooter() {
    var titleEl = document.getElementById("footerTitle");
    var subEl = document.getElementById("footerSub");
    var builtEl = document.getElementById("builtAt");
    if (titleEl) titleEl.textContent = model.meta.title;
    if (subEl) subEl.textContent = model.meta.subtitle;
    if (builtEl) {
      var d = new Date(model.meta.builtAt);
      var formatted = "";
      if (!isNaN(d.getTime())) {
        try {
          formatted = new Intl.DateTimeFormat("gu-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(d);
        } catch (err) {
          formatted = d.toLocaleDateString();
        }
      }
      builtEl.textContent = formatted ? "ડેટા અપડેટ: " + formatted : "સ્થિર ડેટા";
    }
  }

  /* ------------------------------------------------------------------ */
  /* index view                                                          */
  /* ------------------------------------------------------------------ */

  function searchCategory(cat, query) {
    var tokens = tokenize(query);
    if (!tokens.length) return { titleMatch: false, matched: [] };
    var titleHay = norm(cat.title + " " + (cat.fullTitle || ""));
    var titleMatch = tokens.every(function (t) {
      return titleHay.indexOf(t) !== -1;
    });
    var matched = [];
    var items = CAT_ITEMS.get(cat.id) || [];
    for (var i = 0; i < items.length; i++) {
      if (matchesTokens(HAY.get(items[i].key) || "", tokens)) matched.push(items[i]);
    }
    return { titleMatch: titleMatch, matched: matched };
  }

  function categoryCardHtml(cat, info, activeQuery, animate, index) {
    var hasMatch = info.matched.length > 0;
    var href =
      "#/category/" +
      cat.id +
      (activeQuery && hasMatch ? "?q=" + encodeURIComponent(activeQuery) : "");

    var refs = (cat.groups || []).slice(0, 4).map(function (g) {
      return '<span class="ref-chip">' + groupChip(g) + "</span>";
    });
    var more = (cat.groups || []).length - 4;
    if (more > 0) {
      refs.push('<span class="ref-chip ref-chip--more">+' + toGu(more) + "</span>");
    }

    var matchHtml = "";
    if (activeQuery && hasMatch) {
      var first = info.matched[0].a;
      matchHtml =
        '<div class="cat-match">' +
        '<span class="match-badge">આયતોમાં ' +
        toGu(info.matched.length) +
        " મેળ</span>" +
        '<p class="match-snippet"><span class="match-ref">' +
        toGu(first.sura) +
        ":" +
        toGu(first.ayat) +
        "</span> " +
        makeSnippet(first, activeQuery) +
        "</p></div>";
    }

    return (
      '<a class="cat-card' +
      (animate ? " anim" : "") +
      '" href="' +
      esc(href) +
      '" style="--i:' +
      index +
      '">' +
      '<div class="cat-card-top">' +
      '<span class="cat-ord" aria-hidden="true">' +
      toGu(cat.ord) +
      "</span>" +
      '<span class="cat-page">' +
      ICONS.page +
      "પાનું " +
      toGu(cat.page) +
      "</span>" +
      '<span class="cat-arrow" aria-hidden="true">' +
      ICONS.arrowRight +
      "</span>" +
      "</div>" +
      '<h3 class="cat-title">' +
      highlight(cat.title, activeQuery) +
      "</h3>" +
      '<div class="cat-meta">' +
      "<span><b>" +
      toGu(cat.ayatCount) +
      "</b> આયતો</span>" +
      '<span class="meta-dot" aria-hidden="true"></span>' +
      "<span><b>" +
      toGu(cat.surahCount) +
      "</b> સૂરહો</span>" +
      '<span class="meta-dot" aria-hidden="true"></span>' +
      "<span><b>" +
      toGu(cat.refCount) +
      "</b> સંદર્ભો</span>" +
      "</div>" +
      matchHtml +
      '<div class="cat-refs" aria-hidden="true">' +
      refs.join("") +
      "</div>" +
      "</a>"
    );
  }

  function updateIndexResults(query, animate) {
    var grid = document.getElementById("catGrid");
    if (!grid) return;
    var activeQuery = (query || "").trim();
    var infos = model.categories.map(function (cat) {
      return { cat: cat, info: searchCategory(cat, activeQuery) };
    });
    var matched = activeQuery
      ? infos.filter(function (x) {
          return x.info.titleMatch || x.info.matched.length > 0;
        })
      : infos;
    var totalMatches = matched.reduce(function (n, x) {
      return n + x.info.matched.length;
    }, 0);

    grid.innerHTML = matched
      .map(function (x, i) {
        return categoryCardHtml(x.cat, x.info, activeQuery, animate, i);
      })
      .join("");
    grid.hidden = matched.length === 0;

    var titleEl = document.getElementById("listTitle");
    var summaryEl = document.getElementById("resultSummary");
    if (titleEl) titleEl.textContent = activeQuery ? "શોધ પરિણામો" : "વિષય સૂચિ";
    if (summaryEl) {
      if (!activeQuery) {
        summaryEl.textContent =
          toGu(model.categories.length) +
          " વિષયો · " +
          toGu((model.meta.counts && model.meta.counts.refs) || 0) +
          " સંદર્ભો";
      } else if (!matched.length) {
        summaryEl.textContent = "કોઈ મેળ નથી";
      } else if (totalMatches) {
        summaryEl.textContent =
          toGu(matched.length) +
          " વિષયો · " +
          toGu(totalMatches) +
          " મેળ ખાતી આયતો";
      } else {
        summaryEl.textContent = toGu(matched.length) + " વિષયો";
      }
    }

    var noResults = document.getElementById("noResults");
    if (noResults) {
      noResults.hidden = matched.length > 0;
      var qEl = document.getElementById("noResultsQuery");
      if (qEl) qEl.textContent = activeQuery;
    }
  }

  function clearIndexSearch(focus) {
    var input = document.getElementById("indexSearch");
    if (!input) return;
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (focus) input.focus();
  }

  function renderIndex(query, animate) {
    state.view = "index";
    state.indexQuery = query || "";
    state.currentCatId = null;
    state.detailItems = [];
    updateHeader(null);
    document.title = model.meta.title + " — " + model.meta.subtitle;

    var meta = model.meta;
    var counts = meta.counts || {};
    var q = state.indexQuery;
    var hasQuery = Boolean(q.trim());
    var totalCats = model.categories.length;
    var totalRefs = counts.refs || 0;
    var totalAyats = counts.ayats || 0;
    var totalSurahs = counts.surahs || 0;

    appEl.innerHTML =
      '<div class="hero-wrap">' +
      '<section class="hero anim-rise" aria-labelledby="heroTitle">' +
      patternSvg("heroPattern", "hero-pattern") +
      '<div class="hero-rosette" aria-hidden="true">' +
      ROSETTE_SVG +
      "</div>" +
      '<div class="hero-inner">' +
      '<p class="hero-eyebrow">' +
      ICONS.sparkle +
      "<span>" +
      esc(meta.sectionFull || meta.section || "") +
      "</span></p>" +
      '<h1 class="hero-title" id="heroTitle">' +
      esc(meta.title) +
      "</h1>" +
      '<p class="hero-subtitle">' +
      esc(meta.subtitle) +
      "</p>" +
      '<p class="hero-desc">વિષય પસંદ કરો અને તેની અરબી આયતો, ગુજરાતી અર્થ તથા ઉચ્ચારણ એક જ જગ્યાએ વાંચો.</p>' +
      '<dl class="hero-stats" aria-label="સંકલન">' +
      "<div><dt>વિષયો</dt><dd>" +
      toGu(totalCats) +
      "</dd></div>" +
      "<div><dt>સંદર્ભો</dt><dd>" +
      toGu(totalRefs) +
      "</dd></div>" +
      "<div><dt>આયતો</dt><dd>" +
      toGu(totalAyats) +
      "</dd></div>" +
      "<div><dt>સૂરહો</dt><dd>" +
      toGu(totalSurahs) +
      "</dd></div>" +
      "</dl>" +
      "</div>" +
      "</section>" +
      '<div class="search-dock">' +
      '<div class="search-box" role="search">' +
      ICONS.search +
      '<input class="search-input" id="indexSearch" type="text" value="' +
      esc(q) +
      '" placeholder="વિષય, સૂરહ, આયત કે અર્થ શોધો…" aria-label="વિષય અને આયતોમાં શોધો" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<button class="search-clear" id="indexClear" type="button" aria-label="શોધ સાફ કરો"' +
      (q ? "" : " hidden") +
      ">" +
      ICONS.close +
      "</button>" +
      '<kbd class="search-kbd" aria-hidden="true">/</kbd>' +
      "</div>" +
      '<div class="search-hints" id="searchHints"' +
      (hasQuery ? " hidden" : "") +
      ">" +
      '<span class="hints-label">શોધવાનો પ્રયાસ કરો:</span>' +
      '<button class="hint-chip" type="button" data-hint="અલ્લાહ">અલ્લાહ</button>' +
      '<button class="hint-chip" type="button" data-hint="જન્નત">જન્નત</button>' +
      '<button class="hint-chip" type="button" data-hint="૨:૨૫૫">૨:૨૫૫</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<section class="index-section" aria-labelledby="listTitle">' +
      '<div class="section-head">' +
      '<h2 class="section-title" id="listTitle">વિષય સૂચિ</h2>' +
      '<p class="result-summary" id="resultSummary" role="status" aria-live="polite"></p>' +
      "</div>" +
      '<div class="cat-grid" id="catGrid"></div>' +
      '<div class="empty-state" id="noResults" hidden>' +
      '<div class="empty-icon" aria-hidden="true">' +
      ICONS.searchPlain +
      "</div>" +
      '<h3 class="empty-title">કોઈ વિષય કે આયત મળી નથી</h3>' +
      '<p class="empty-text">“<strong id="noResultsQuery"></strong>” માટે કોઈ મેળ મળ્યો નથી. બીજો શબ્દ કે આયતનો સંદર્ભ અજમાવો.</p>' +
      '<button class="btn-outline" id="noResultsClear" type="button">' +
      ICONS.close +
      " શોધ સાફ કરો</button>" +
      "</div>" +
      "</section>";

    updateIndexResults(q, Boolean(animate));

    var input = document.getElementById("indexSearch");
    var clearBtn = document.getElementById("indexClear");
    var hints = document.getElementById("searchHints");
    var emptyClear = document.getElementById("noResultsClear");

    if (input && clearBtn && hints) {
      input.addEventListener("input", function () {
        var value = input.value;
        state.indexQuery = value;
        var active = Boolean(value.trim());
        clearBtn.hidden = !value;
        hints.hidden = active;
        history.replaceState(
          null,
          "",
          active ? "#/?q=" + encodeURIComponent(value.trim()) : "#/"
        );
        updateIndexResults(value, false);
      });
      clearBtn.addEventListener("click", function () {
        clearIndexSearch(true);
      });
      hints.addEventListener("click", function (event) {
        var chip = event.target.closest ? event.target.closest("[data-hint]") : null;
        if (!chip) return;
        input.value = chip.getAttribute("data-hint") || "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      });
    }
    if (emptyClear) {
      emptyClear.addEventListener("click", function () {
        clearIndexSearch(true);
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* category view                                                       */
  /* ------------------------------------------------------------------ */

  function audioHtml(audio) {
    if (!audio) return "";
    var items = [];
    if (audio.surah) items.push({ label: "સૂરહનું ઓડિયો", url: audio.surah });
    if (audio.juz1) items.push({ label: "જુઝનું ઓડિયો", url: audio.juz1 });
    if (audio.juz2) items.push({ label: "જુઝનું ઓડિયો (વૈકલ્પિક)", url: audio.juz2 });
    if (!items.length) return "";
    return (
      '<div class="audio-box">' +
      '<div class="audio-title">' +
      ICONS.volume +
      " ઓડિયો સાંભળો</div>" +
      items
        .map(function (it) {
          return (
            '<div class="audio-item"><span class="audio-label">' +
            esc(it.label) +
            '</span><audio controls preload="none" src="' +
            esc(it.url) +
            '"></audio></div>'
          );
        })
        .join("") +
      "</div>"
    );
  }

  function ayahCardHtml(ayah, index) {
    var tags = [
      '<span class="tag tag-type">' + esc(typeGuj(ayah.type)) + "</span>",
      '<span class="tag">જુઝ ' + toGu(ayah.juz) + "</span>",
      '<span class="tag">રુકુ ' + toGu(ayah.ruku) + "</span>",
      '<span class="tag">પેજ ' + toGu(ayah.page) + "</span>",
    ];
    if (ayah.suraAyat) {
      tags.push('<span class="tag">સૂરહમાં ' + toGu(ayah.suraAyat) + " આયતો</span>");
    }
    if (ayah.sajda) {
      tags.push('<span class="tag tag-accent">સજ્દા આયત</span>');
    }

    var notes = ayah.notes
      ? '<details class="note-box"><summary>નોંધ વાંચો</summary><div class="note-body">' +
        esc(ayah.notes) +
        "</div></details>"
      : "";

    return (
      '<article class="ayah-card' +
      (index < 8 ? " anim" : "") +
      '" id="ayah-' +
      ayah.sura +
      "-" +
      ayah.ayat +
      '" style="--i:' +
      index +
      '">' +
      '<header class="ayah-head">' +
      '<div class="ayah-ident">' +
      '<span class="ref-badge" title="સૂરહ ' +
      toGu(ayah.sura) +
      " · આયત " +
      toGu(ayah.ayat) +
      '">' +
      toGu(ayah.sura) +
      ":" +
      toGu(ayah.ayat) +
      "</span>" +
      '<div class="surah-info">' +
      '<div class="surah-line">' +
      '<h3 class="surah-guj">' +
      esc(ayah.suraGuj) +
      "</h3>" +
      '<span class="surah-ar" lang="ar" dir="rtl">' +
      esc(ayah.suraAr) +
      "</span>" +
      "</div>" +
      '<div class="ayah-tags">' +
      tags.join("") +
      "</div>" +
      "</div>" +
      "</div>" +
      "</header>" +
      '<div class="ayah-ar" lang="ar" dir="rtl">' +
      esc(ayah.ar) +
      "</div>" +
      '<div class="translit-block">' +
      '<div class="field-label">ઉચ્ચારણ</div>' +
      '<p class="ayah-translit" lang="gu" dir="ltr">' +
      esc(ayah.tl) +
      "</p>" +
      "</div>" +
      '<div class="translation-block">' +
      '<div class="field-label field-label--green">અર્થ</div>' +
      '<p class="ayah-guj" lang="gu">' +
      esc(ayah.guj) +
      "</p>" +
      "</div>" +
      notes +
      audioHtml(ayah.audio) +
      "</article>"
    );
  }

  function applyDetailFilter(query, updateUrl) {
    var raw = query || "";
    var active = raw.trim();
    var filtering = Boolean(active);
    var tokens = tokenize(active);
    var shown = 0;
    var items = state.detailItems || [];

    for (var i = 0; i < items.length; i++) {
      var ok = !filtering || matchesTokens(items[i].hay, tokens);
      items[i].el.hidden = !ok;
      if (ok) shown++;
    }

    var countEl = document.getElementById("detailCount");
    if (countEl) {
      countEl.innerHTML = filtering
        ? "<b>" + toGu(shown) + "</b> / " + toGu(items.length) + " આયતો"
        : "<b>" + toGu(items.length) + "</b> આયતો";
    }

    var clearBtn = document.getElementById("detailClear");
    if (clearBtn) clearBtn.hidden = raw.length === 0;

    var listEl = document.getElementById("ayahList");
    if (listEl) listEl.hidden = shown === 0;

    var emptyEl = document.getElementById("detailEmpty");
    if (emptyEl) {
      emptyEl.hidden = shown > 0;
      var qEl = document.getElementById("detailEmptyQuery");
      if (qEl) qEl.textContent = active;
    }

    state.detailQuery = raw;
    if (updateUrl && state.currentCatId != null) {
      history.replaceState(
        null,
        "",
        filtering
          ? "#/category/" + state.currentCatId + "?q=" + encodeURIComponent(active)
          : "#/category/" + state.currentCatId
      );
    }
  }

  function clearDetailFilter(focus) {
    var input = document.getElementById("detailSearch");
    if (!input) return;
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (focus) input.focus();
  }

  function renderCategory(cat, query) {
    state.view = "category";
    state.currentCatId = cat.id;
    state.detailQuery = query || "";

    updateHeader(cat);
    document.title = cat.title + " — " + model.meta.title;

    var total = model.categories.length;
    var idx = 0;
    for (var i = 0; i < model.categories.length; i++) {
      if (model.categories[i].id === cat.id) {
        idx = i;
        break;
      }
    }
    var prevCat = model.categories[(idx - 1 + total) % total];
    var nextCat = model.categories[(idx + 1) % total];
    var items = CAT_ITEMS.get(cat.id) || [];
    var q = (query || "").trim();

    appEl.innerHTML =
      '<div class="detail-top anim-rise">' +
      '<a class="back-link" href="#/" data-back>' +
      ICONS.arrowLeft +
      " બધા વિષયો</a>" +
      '<span class="detail-progress">વિષય <b>' +
      toGu(idx + 1) +
      "</b> / " +
      toGu(total) +
      "</span>" +
      "</div>" +
      '<section class="cat-hero anim-rise" aria-labelledby="catTitle" style="animation-delay: 40ms">' +
      patternSvg("catPattern", "cat-hero-pattern") +
      '<div class="cat-hero-art" aria-hidden="true">' +
      ROSETTE_SVG +
      "</div>" +
      '<div class="cat-hero-ord" aria-label="વિષય ' +
      toGu(cat.ord) +
      '"><span class="ord-label">વિષય</span><span class="ord-num">' +
      toGu(cat.ord) +
      "</span></div>" +
      '<div class="cat-hero-main">' +
      '<p class="cat-hero-eyebrow">મઝામીને કુરઆન · ' +
      esc(model.meta.section || "") +
      "</p>" +
      '<h1 class="cat-hero-title" id="catTitle">' +
      esc(cat.title) +
      "</h1>" +
      '<div class="cat-hero-meta">' +
      '<span class="hero-meta-item">' +
      ICONS.page +
      " પાનું " +
      toGu(cat.page) +
      "</span>" +
      '<span class="hero-meta-item">' +
      toGu(cat.refCount) +
      " સંદર્ભો</span>" +
      '<span class="hero-meta-item">' +
      toGu(cat.ayatCount) +
      " આયતો</span>" +
      '<span class="hero-meta-item">' +
      toGu(cat.surahCount) +
      " સૂરહો</span>" +
      "</div>" +
      "</div>" +
      "</section>" +
      '<div class="detail-toolbar anim-rise" style="animation-delay: 80ms">' +
      '<div class="search-box" role="search">' +
      ICONS.search +
      '<input class="search-input" id="detailSearch" type="text" value="' +
      esc(q) +
      '" placeholder="આ વિષયની આયતો, અર્થ કે સંદર્ભ શોધો…" aria-label="આ વિષયની આયતોમાં શોધો" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<button class="search-clear" id="detailClear" type="button" aria-label="ફિલ્ટર સાફ કરો"' +
      (q ? "" : " hidden") +
      ">" +
      ICONS.close +
      "</button>" +
      '<kbd class="search-kbd" aria-hidden="true">/</kbd>' +
      "</div>" +
      '<div class="detail-count" id="detailCount" role="status" aria-live="polite"></div>' +
      "</div>" +
      '<div class="ayah-list" id="ayahList">' +
      items
        .map(function (item, i) {
          return ayahCardHtml(item.a, i);
        })
        .join("") +
      "</div>" +
      '<div class="empty-state" id="detailEmpty" hidden>' +
      '<div class="empty-icon" aria-hidden="true">' +
      ICONS.searchPlain +
      "</div>" +
      '<h3 class="empty-title">કોઈ આયત મળી નથી</h3>' +
      '<p class="empty-text">“<strong id="detailEmptyQuery"></strong>” માટે આ વિષયમાં કોઈ મેળ મળ્યો નથી. બીજો શબ્દ અજમાવો અથવા ફિલ્ટર દૂર કરો.</p>' +
      '<button class="btn-outline" id="detailEmptyClear" type="button">' +
      ICONS.close +
      " ફિલ્ટર દૂર કરો</button>" +
      "</div>" +
      '<nav class="cat-pager" aria-label="અન્ય વિષયો">' +
      '<a class="pager-link pager-prev" href="#/category/' +
      prevCat.id +
      '"><span class="pager-kicker">← પાછલો વિષય</span><span class="pager-title">' +
      esc(prevCat.title) +
      "</span></a>" +
      '<a class="pager-all" href="#/">' +
      ICONS.grid +
      " બધા વિષયો</a>" +
      '<a class="pager-link pager-next" href="#/category/' +
      nextCat.id +
      '"><span class="pager-kicker">આગલો વિષય →</span><span class="pager-title">' +
      esc(nextCat.title) +
      "</span></a>" +
      "</nav>";

    var cards = appEl.querySelectorAll("#ayahList .ayah-card");
    state.detailItems = items.map(function (item, i) {
      return { key: item.key, a: item.a, hay: HAY.get(item.key) || "", el: cards[i] };
    });

    var input = document.getElementById("detailSearch");
    var clearBtn = document.getElementById("detailClear");
    var emptyClear = document.getElementById("detailEmptyClear");

    if (input) {
      input.addEventListener("input", function () {
        applyDetailFilter(input.value, true);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        clearDetailFilter(true);
      });
    }
    if (emptyClear) {
      emptyClear.addEventListener("click", function () {
        clearDetailFilter(true);
      });
    }

    applyDetailFilter(q, false);
  }

  /* ------------------------------------------------------------------ */
  /* global bindings                                                     */
  /* ------------------------------------------------------------------ */

  document.addEventListener("click", function (event) {
    var target = event.target;
    var back = target && target.closest ? target.closest("[data-back]") : null;
    if (!back) return;
    if (state.cameFromIndex) {
      event.preventDefault();
      history.back();
    }
  });

  document.addEventListener("keydown", function (event) {
    var active = document.activeElement;
    var tag = active && active.tagName ? active.tagName : "";
    var typing =
      tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(active && active.isContentEditable);

    if (
      event.key === "/" &&
      !typing &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      var search = document.querySelector("#indexSearch, #detailSearch");
      if (search) {
        event.preventDefault();
        search.focus();
        if (search.select) search.select();
      }
      return;
    }

    if (event.key === "Escape" && active && active.classList && active.classList.contains("search-input")) {
      if (active.value) {
        active.value = "";
        active.dispatchEvent(new Event("input", { bubbles: true }));
      } else {
        active.blur();
      }
    }
  });

  var skipLink = document.getElementById("skipLink");
  if (skipLink) {
    skipLink.addEventListener("click", function (event) {
      event.preventDefault();
      var main = document.getElementById("main");
      if (!main) return;
      try {
        main.focus({ preventScroll: true });
      } catch (err) {
        main.focus();
      }
      main.scrollIntoView({ block: "start" });
    });
  }

  window.addEventListener("hashchange", handleRoute);

  initFooter();
  handleRoute();
})();
