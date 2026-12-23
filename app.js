
/* મઝામીને કુરઆન — static index (letters -> topics -> ayahs) */
(function () {
  "use strict";

  var model = window.MAZAMEEN;
  var appEl = document.getElementById("app");
  if (!appEl) return;
  if (!model || !Array.isArray(model.letters) || !Array.isArray(model.topics) || !model.ayats || !model.meta) {
    appEl.innerHTML = '<div class="empty-state"><div class="empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 7.5v6"/><path d="M12 16.8v.2"/><circle cx="12" cy="12" r="9"/></svg></div><h3 class="empty-title">ડેટા લોડ થઈ શક્યો નથી</h3><p class="empty-text"><span lang="en">data.js</span> મળ્યો નથી. <span lang="en">python3 build_db.py</span> ચલાવો.</p></div>';
    return;
  }

  var GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
  function toGu(v) { return String(v == null ? "" : v).replace(/[0-9]/g, function (d) { return GU_DIGITS.charAt(Number(d)); }); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) { return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]; }); }
  function norm(v) {
    return String(v == null ? "" : v).normalize("NFC").toLowerCase()
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/\s+/g, " ").trim();
  }
  function tokenize(q) { return norm(q).split(" ").filter(Boolean); }
  function matchesTokens(hay, tokens) { if (!tokens.length) return false; for (var i=0;i<tokens.length;i++){ if (hay.indexOf(tokens[i])===-1) return false; } return true; }
  function typeGuj(t) { if (t==="Madani") return "મદની"; if (t==="Makki") return "મક્કી"; return t||""; }
  function ayahKey(s,a){ return s+":"+a; }
  function getAyah(s,a){ return model.ayats[ayahKey(s,a)]; }

  var ICONS = {
    search: '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.4 4.4"/></svg>',
    searchPlain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.4 4.4"/><path d="M8.2 11h5.6" opacity=".55"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.3"/></svg>',
    volume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.5 2.2c.55 5 2.35 7.35 7.3 7.9v.7c-4.95.55-6.75 2.9-7.3 7.9h-.7c-.55-5-2.35-7.35-7.3-7.9v-.7c4.95-.55 6.75-2.9 7.3-7.9z"/><path d="M19 14.6c.25 2.2 1.1 3.3 3.3 3.5v.35c-2.2.25-3.05 1.35-3.3 3.55h-.35c-.25-2.2-1.1-3.3-3.3-3.55v-.35c2.2-.2 3.05-1.3 3.3-3.5z" opacity=".8"/></svg>'
  };
  var ROSETTE_SVG = '<svg viewBox="0 0 400 400" fill="none" aria-hidden="true" focusable="false"><circle cx="200" cy="200" r="184" stroke="#e7c98a" stroke-opacity=".28"/><circle cx="200" cy="200" r="160" stroke="#e2bf7d" stroke-opacity=".24" stroke-dasharray="2 8" stroke-linecap="round"/><g stroke="#e7c98a" stroke-opacity=".34"><rect x="88" y="88" width="224" height="224" rx="6"/><rect x="88" y="88" width="224" height="224" rx="6" transform="rotate(45 200 200)"/></g><g stroke="#e7c98a" stroke-opacity=".2"><rect x="124" y="124" width="152" height="152" rx="4" transform="rotate(22.5 200 200)"/><rect x="124" y="124" width="152" height="152" rx="4" transform="rotate(67.5 200 200)"/></g><circle cx="200" cy="200" r="102" fill="#0b3025" fill-opacity=".35" stroke="#e7c98a" stroke-opacity=".4"/><circle cx="200" cy="200" r="76" stroke="#e7c98a" stroke-opacity=".35"/><path d="M200 140 L214.5 185.5 L260 200 L214.5 214.5 L200 260 L185.5 214.5 L140 200 L185.5 185.5 Z" stroke="#f2d79f" stroke-opacity=".72"/><circle cx="200" cy="200" r="9" fill="#f2d79f" fill-opacity=".75"/><g fill="#f2d79f" fill-opacity=".55"><circle cx="200" cy="34" r="3"/><circle cx="200" cy="366" r="3"/><circle cx="34" cy="200" r="3"/><circle cx="366" cy="200" r="3"/></g></svg>';
  function patternSvg(id, className) { return '<svg class="'+className+'" aria-hidden="true" focusable="false"><defs><pattern id="'+id+'" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M28 2 L54 28 L28 54 L2 28 Z" fill="none" stroke="#f2d79f" stroke-width=".8"/><circle cx="28" cy="28" r="5" fill="none" stroke="#f2d79f" stroke-width="4"/></pattern></defs><rect width="100%" height="100%" fill="url(#'+id+')"/></svg>'; }

  var TOPICS_BY_ID = new Map();
  var TOPICS_BY_LETTER = new Map();
  model.topics.forEach(function (t) {
    TOPICS_BY_ID.set(t.n, t);
    if (!TOPICS_BY_LETTER.has(t.ord)) TOPICS_BY_LETTER.set(t.ord, []);
    TOPICS_BY_LETTER.get(t.ord).push(t);
  });
  var LETTERS_BY_ORD = new Map();
  model.letters.forEach(function (l) { LETTERS_BY_ORD.set(l.ord, l); });

  var AYAH_HAY = new Map();
  Object.keys(model.ayats).forEach(function (k) {
    var a = model.ayats[k];
    AYAH_HAY.set(k, norm([a.s+":"+a.a, toGu(a.s)+":"+toGu(a.a), "સૂરહ "+toGu(a.s)+" આયત "+toGu(a.a), a.sn, a.sa, a.st, typeGuj(a.st), a.ar, a.gu, a.nt].join(" \n ")));
  });
  var TOPIC_HAY = new Map();
  model.topics.forEach(function (t) {
    TOPIC_HAY.set(t.n, norm([t.title, t.letter, "topic "+t.n, "વિષય "+toGu(t.n), t.page].join(" ")));
  });

  var state = { view:"home", homeQuery:"", letterOrd:null, letterQuery:"", topicNo:null, topicQuery:"", detailItems:[], cameFromIndex:false };

  /* reading font size (applies to arabic, transliteration and translation) */
  var FS_KEY = "mazameen-fontsize";
  var FS_LEVELS = [
    { scale: 0.8,  label: "ખૂબ નાનું" },
    { scale: 0.9,  label: "નાનું" },
    { scale: 1,    label: "સાદું" },
    { scale: 1.12, label: "મોટું" },
    { scale: 1.28, label: "ખૂબ મોટું" },
    { scale: 1.5,  label: "વિશાળ" }
  ];
  var fsIdx = 2;
  try {
    var fsSaved = parseInt(localStorage.getItem(FS_KEY), 10);
    if (fsSaved >= 0 && fsSaved < FS_LEVELS.length) fsIdx = fsSaved;
  } catch (e) {}
  function applyFontSize() {
    document.documentElement.setAttribute("data-fs", String(fsIdx));
    var minus = document.getElementById("fsMinus"), plus = document.getElementById("fsPlus"), val = document.getElementById("fsVal");
    if (minus) minus.disabled = fsIdx === 0;
    if (plus) plus.disabled = fsIdx === FS_LEVELS.length - 1;
    if (val) val.textContent = FS_LEVELS[fsIdx].label;
    try { localStorage.setItem(FS_KEY, String(fsIdx)); } catch (e) {}
  }
  function fontCtlHtml() {
    return '<div class="font-ctl" role="group" aria-label="વાંચવાના અક્ષરનું કદ">' +
      '<span class="font-ctl-cap" aria-hidden="true">અક્ષર કદ</span>' +
      '<button type="button" class="font-ctl-btn" id="fsMinus" data-fs-step="-1" title="અક્ષર કદ ઘટાડો" aria-label="અક્ષર કદ ઘટાડો"><span class="font-ctl-glyph" aria-hidden="true">અ</span></button>' +
      '<span class="font-ctl-val" id="fsVal" aria-live="polite"></span>' +
      '<button type="button" class="font-ctl-btn" id="fsPlus" data-fs-step="1" title="અક્ષર કદ વધારો" aria-label="અક્ષર કદ વધારો"><span class="font-ctl-glyph font-ctl-glyph--big" aria-hidden="true">અ</span></button>' +
    '</div>';
  }

  function parseHash() {
    var raw = String(location.hash || "").replace(/^#\/?/, "");
    var qi = raw.indexOf("?");
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var q = "";
    try { q = new URLSearchParams(qi >= 0 ? raw.slice(qi+1) : "").get("q") || ""; } catch (e) { q = ""; }
    var m;
    m = /^letter\/(\d+)\/?$/.exec(path);
    if (m) return { view:"letter", ord:Number(m[1]), q:q };
    m = /^topic\/(\d+)\/?$/.exec(path);
    if (m) return { view:"topic", n:Number(m[1]), q:q };
    return { view:"home", q:q };
  }
  function routeFor(view, id, q) {
    var base = view === "letter" ? "#/letter/"+id : view === "topic" ? "#/topic/"+id : "#/";
    if (q && q.trim()) base += "?q=" + encodeURIComponent(q.trim());
    return base;
  }
  function updateHeader(opts) {
    var el = document.getElementById("headerAction");
    if (!el) return;
    if (!opts || !opts.back) { el.innerHTML = ""; return; }
    el.innerHTML = '<a class="header-back" href="'+esc(opts.back)+'" data-back="1">'+ICONS.arrowLeft+'<span>'+esc(opts.label||"પાછા")+'</span></a>';
  }
  function searchTopic(topic, q) {
    var tokens = tokenize(q);
    var titleMatch = !tokens.length || matchesTokens(TOPIC_HAY.get(topic.n) || "", tokens);
    var matched = [];
    if (tokens.length) {
      for (var i=0;i<topic.refs.length;i++){
        var r = topic.refs[i], k = ayahKey(r.s,r.a), hay = AYAH_HAY.get(k) || "";
        if (matchesTokens(hay, tokens)) matched.push({s:r.s,a:r.a,k:k});
      }
    }
    return { titleMatch: titleMatch, matched: matched };
  }
  function highlight(text, query) {
    var raw = (query||"").trim(); if (!raw) return esc(text);
    var s = String(text); var idx = s.toLowerCase().indexOf(raw.toLowerCase());
    if (idx===-1) return esc(s);
    return esc(s.slice(0,idx)) + "<mark>" + esc(s.slice(idx, idx+raw.length)) + "</mark>" + esc(s.slice(idx+raw.length));
  }
  function snippetFor(k, query) {
    var a = model.ayats[k]; if (!a) return "";
    var tokens = (query||"").trim().split(/\s+/).filter(Boolean);
    var sources = [a.gu, a.ar, a.sn];
    for (var s=0;s<sources.length;s++){
      var text = String(sources[s]||"").replace(/\s+/g," ").trim(); if(!text) continue;
      var lower = text.toLowerCase();
      for (var t=0;t<tokens.length;t++){
        var tok = tokens[t].toLowerCase(); var idx = lower.indexOf(tok); if (idx===-1) continue;
        var start = Math.max(0, idx-28), end = Math.min(text.length, idx+tok.length+60);
        var html = (start>0?"… ":"") + esc(text.slice(start,idx)) + "<mark>" + esc(text.slice(idx,idx+tok.length)) + "</mark>" + esc(text.slice(idx+tok.length,end)) + (end<text.length?" …":"");
        if (s===1) return '<span class="snippet-ar" lang="ar" dir="rtl">'+html+'</span>';
        return html;
      }
    }
    var fallback = String(a.gu||a.ar||"").replace(/\s+/g," ").trim();
    return esc(fallback.slice(0,100)) + (fallback.length>100?" …":"");
  }

  function letterCardHtml(letter, animate, i) {
    return '<a class="cat-card letter-card'+(animate?' anim':'')+'" style="--i:'+i+'" href="#/letter/'+letter.ord+'">' +
      '<div class="cat-card-top"><span class="cat-num letter-badge">'+esc(letter.letter)+'</span><span class="cat-page">વિષયો '+toGu(letter.topicCount)+'</span></div>' +
      '<h3 class="cat-title">'+esc(letter.letter)+'</h3>' +
      '<p class="cat-sub">વિષય ક્રમ '+toGu(letter.range[0])+' થી '+toGu(letter.range[1])+'</p>' +
      '<div class="cat-meta"><span class="meta-pill"><b>'+toGu(letter.topicCount)+'</b> વિષયો</span><span class="meta-pill"><b>'+toGu(letter.itemCount)+'</b> આયતો</span></div>' +
      '<div class="cat-refs" aria-hidden="true"><span class="ref-chip">'+toGu(letter.range[0])+'–'+toGu(letter.range[1])+'</span></div></a>';
  }

  function topicCardHtml(t, info, q, animate, i) {
    var refs = [];
    var show = t.refs.slice(0,5);
    for (var r=0;r<show.length;r++) refs.push('<span class="ref-chip">'+toGu(show[r].s)+':'+toGu(show[r].a)+'</span>');
    if (t.refs.length > show.length) refs.push('<span class="ref-chip ref-more">+'+toGu(t.refs.length-show.length)+'</span>');
    var matchHtml = '';
    if (q && info && info.matched.length) {
      var ms = info.matched.slice(0,2).map(function(m){
        return '<span class="match-item"><span class="match-ref">'+toGu(m.s)+':'+toGu(m.a)+'</span><span class="match-text">'+snippetFor(m.k,q)+'</span></span>';
      }).join('');
      var more = info.matched.length>2 ? '<span class="match-more">+'+toGu(info.matched.length-2)+' વધુ મેળ</span>' : '';
      matchHtml = '<div class="cat-matches"><div class="match-head">મળેલી આયતો</div>'+ms+more+'</div>';
    }
    return '<a class="cat-card'+(animate?' anim':'')+'" style="--i:'+i+'" href="#/topic/'+t.n+(q&&q.trim()?'?q='+encodeURIComponent(q.trim()):'')+'">' +
      '<div class="cat-card-top"><span class="cat-num">'+toGu(t.n)+'</span>' + (t.page?'<span class="cat-page">પૃષ્ઠ '+esc(t.page)+'</span>':'<span class="cat-page">'+esc(t.letter)+'</span>') + '</div>' +
      '<h3 class="cat-title">'+(q?highlight(t.title,q):esc(t.title))+'</h3>' +
      '<div class="cat-meta"><span class="meta-pill"><b>'+toGu(t.ic)+'</b> આયતો</span>'+(t.ic===0?'<span class="meta-pill meta-pill-warn">સંદર્ભ ઉપલબ્ધ નથી</span>':'')+'</div>' +
      matchHtml + '<div class="cat-refs" aria-hidden="true">'+refs.join('')+'</div></a>';
  }

  function bindSearch(inputId, clearId, hintsId, emptyClearId, onChange) {
    var input = document.getElementById(inputId);
    var clearBtn = document.getElementById(clearId);
    var hints = document.getElementById(hintsId);
    var emptyClear = document.getElementById(emptyClearId);
    if (input) {
      input.addEventListener('input', function(){
        var v = input.value;
        if (clearBtn) clearBtn.hidden = !v;
        if (hints) hints.hidden = Boolean(v.trim());
        onChange(v);
      });
    }
    if (clearBtn) clearBtn.addEventListener('click', function(){ if(!input) return; input.value=''; input.dispatchEvent(new Event('input',{bubbles:true})); input.focus(); });
    if (hints) hints.addEventListener('click', function(e){ var chip=e.target.closest?e.target.closest('[data-hint]'):null; if(!chip||!input) return; input.value=chip.getAttribute('data-hint')||''; input.dispatchEvent(new Event('input',{bubbles:true})); input.focus(); });
    if (emptyClear) emptyClear.addEventListener('click', function(){ if(!input) return; input.value=''; input.dispatchEvent(new Event('input',{bubbles:true})); input.focus(); });
  }

  /* hint chips derived from topic titles */
  var HINT_STOP = {"છે":1,"થી":1,"થિ":1,"થઈ":1,"અને":1,"માટે":1,"ના":1,"ની":1,"ને":1,"કરો":1,"કરવા":1,"કરી":1,"કરે":1,"સર્વે":1,"દરેક":1,"થતા":1,"થાય":1,"થવા":1,"નું":1,"એ":1,"કે":1,"પણ":1,"સાથે":1,"વિષય":1,"આયત":1,"આયતો":1,"સૂરહ":1,"રુકુ":1,"દ્વારા":1,"થકી":1,"જ":1,"જે":1,"નથી":1,"હોય":1,"થઈ":1};
  var HINT_CACHE = null;
  function hintTerms() {
    if (HINT_CACHE) return HINT_CACHE;
    var counts = new Map();
    model.topics.forEach(function (t) {
      tokenize(t.title).forEach(function (w) {
        if (w.length < 3 || HINT_STOP[w] || !/^[ઁ-୏]+$/.test(w)) return;
        counts.set(w, (counts.get(w) || 0) + 1);
      });
    });
    var arr = []; counts.forEach(function (c, w) { arr.push({ w: w, c: c }); });
    arr.sort(function (a, b) { return b.c - a.c || (a.w < b.w ? -1 : 1); });
    var curated = ["અલ્લાહ", "નમાઝ", "કયામત", "૨:૨૫૫"];
    var seen = {}; var out = [];
    curated.concat(arr.slice(0, 8).map(function (x) { return x.w; })).forEach(function (w) {
      if (!seen[w]) { seen[w] = 1; out.push(w); }
    });
    HINT_CACHE = out.slice(0, 12);
    return HINT_CACHE;
  }

  /* HOME */
  function renderHome(query, animate) {
    state.view='home'; state.homeQuery=query||''; state.letterOrd=null; state.topicNo=null; state.detailItems=[]; state.cameFromIndex=false;
    updateHeader(null);
    document.title = model.meta.title + ' — ' + model.meta.subtitle;
    var counts = model.meta.counts||{};
    var q = state.homeQuery; var hasQuery = Boolean(q.trim());
    appEl.innerHTML =
      '<div class="hero-wrap"><section class="hero anim-rise" aria-labelledby="heroTitle">' + patternSvg('heroPattern','hero-pattern') +
      '<div class="hero-rosette" aria-hidden="true">'+ROSETTE_SVG+'</div>' +
      '<div class="hero-inner"><p class="hero-eyebrow">'+ICONS.sparkle+'<span>વિષયવાર કુરઆની આયતો</span></p>' +
      '<h1 class="hero-title" id="heroTitle">'+esc(model.meta.title)+'</h1>' +
      '<p class="hero-subtitle">'+esc(model.meta.subtitle)+'</p>' +
      '<p class="hero-desc">અક્ષર પસંદ કરો, પછી વિષય પસંદ કરો અને અરબી આયત, ઉચ્ચારણ, ગુજરાતી અર્થ તથા માહિતી વાંચો.</p>' +
      '<dl class="hero-stats" aria-label="સંકલન">' +
      '<div><dt>અક્ષરો</dt><dd>'+toGu(counts.letters||model.letters.length)+'</dd></div>' +
      '<div><dt>વિષયો</dt><dd>'+toGu(counts.topics||model.topics.length)+'</dd></div>' +
      '<div><dt>આયતો</dt><dd>'+toGu(counts.items||0)+'</dd></div>' +
      '<div><dt>યુનિક આયતો</dt><dd>'+toGu(counts.uniqueAyats||0)+'</dd></div>' +
      '</dl></div></section>' +
      '<div class="search-dock"><div class="search-box" role="search">'+ICONS.search+
      '<input class="search-input" id="homeSearch" type="text" value="'+esc(q)+'" placeholder="વિષય, સૂરહ, આયત કે અર્થ શોધો…" aria-label="વિષય અને આયતોમાં શોધો" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<button class="search-clear" id="homeClear" type="button" aria-label="શોધ સાફ કરો"'+(q?'':' hidden')+'>'+ICONS.close+'</button>' +
      '<kbd class="search-kbd" aria-hidden="true">/</kbd></div>' +
      '<div class="search-hints" id="homeHints"'+(hasQuery?' hidden':'')+'><span class="hints-label">શોધવાનો પ્રયાસ કરો:</span>' +
      hintTerms().map(function (w) { return '<button class="hint-chip" type="button" data-hint="'+esc(w)+'">'+esc(w)+'</button>'; }).join('') +
      '</div></div></div>' +
      '<section class="index-section" aria-labelledby="listTitle"><div class="section-head"><h2 class="section-title" id="listTitle">'+(hasQuery?'શોધ પરિણામો':'અક્ષર પસંદ કરો')+'</h2><p class="result-summary" id="homeSummary" role="status" aria-live="polite"></p></div>' +
      '<div class="cat-grid letter-grid" id="homeGrid"></div>' +
      '<div class="empty-state" id="homeEmpty" hidden><div class="empty-icon" aria-hidden="true">'+ICONS.searchPlain+'</div><h3 class="empty-title">કોઈ મેળ મળ્યો નથી</h3><p class="empty-text">“<strong id="homeEmptyQ"></strong>” માટે કોઈ પરિણામ મળ્યું નથી.</p><button class="btn-outline" id="homeEmptyClear" type="button">'+ICONS.close+' શોધ સાફ કરો</button></div></section>';
    updateHomeResults(q, Boolean(animate));
    bindSearch('homeSearch','homeClear','homeHints','homeEmptyClear', function(v){ state.homeQuery=v; history.replaceState(null,'', v.trim()?'#/?q='+encodeURIComponent(v.trim()):'#/'); updateHomeResults(v,false); var t=document.getElementById('listTitle'); if(t) t.textContent=v.trim()?'શોધ પરિણામો':'અક્ષર પસંદ કરો'; });
  }
  function updateHomeResults(query, animate) {
    var grid=document.getElementById('homeGrid'); if(!grid) return;
    var q=(query||'').trim(); var summary=document.getElementById('homeSummary'); var empty=document.getElementById('homeEmpty'); var emptyQ=document.getElementById('homeEmptyQ');
    if (!q) {
      grid.className='cat-grid letter-grid';
      grid.innerHTML = model.letters.map(function(l,i){ return letterCardHtml(l, animate, i); }).join('');
      grid.hidden=false; if(summary) summary.textContent = toGu(model.letters.length)+' અક્ષરો · '+toGu(model.topics.length)+' વિષયો'; if(empty) empty.hidden=true; return;
    }
    var matches=[]; model.topics.forEach(function(t){ var info=searchTopic(t,q); if(info.titleMatch||info.matched.length) matches.push({t:t,info:info}); });
    grid.className='cat-grid';
    grid.innerHTML = matches.slice(0,240).map(function(x,i){ return topicCardHtml(x.t,x.info,q,animate,i); }).join('');
    grid.hidden = matches.length===0;
    var totalAy = matches.reduce(function(n,x){ return n+x.info.matched.length; },0);
    if(summary) summary.textContent = matches.length ? (toGu(matches.length)+' વિષયો'+(totalAy?' · '+toGu(totalAy)+' આયત મેળ':'')) : 'કોઈ મેળ નથી';
    if(empty){ empty.hidden = matches.length!==0; if(emptyQ) emptyQ.textContent=q; }
  }

  /* LETTER */
  function renderLetter(ord, query, animate) {
    var letter = LETTERS_BY_ORD.get(ord);
    if (!letter) { renderHome('', true); return; }
    state.view='letter'; state.letterOrd=ord; state.letterQuery=query||''; state.topicNo=null; state.detailItems=[];
    updateHeader({back:'#/', label:'અક્ષરો'});
    document.title = letter.letter + ' — ' + model.meta.title;
    var q = state.letterQuery; var hasQuery = Boolean(q.trim());
    var topics = TOPICS_BY_LETTER.get(ord) || [];
    appEl.innerHTML =
      '<section class="detail-hero anim-rise">' +
        '<div class="breadcrumb"><a href="#/">અક્ષરો</a><span class="breadcrumb-sep" aria-hidden="true">/</span><span class="breadcrumb-current">'+esc(letter.letter)+'</span></div>' +
        '<div class="detail-head">' +
          '<div class="detail-num" aria-hidden="true"><span class="detail-num-inner">'+esc(letter.letter)+'</span></div>' +
          '<div class="detail-title-wrap">' +
            '<p class="detail-kicker">અક્ષર '+toGu(ord)+'</p>' +
            '<h1 class="detail-title">'+esc(letter.letter)+'</h1>' +
            '<div class="detail-meta">' +
              '<span class="meta-pill"><b>'+toGu(topics.length)+'</b> વિષયો</span>' +
              '<span class="meta-pill"><b>'+toGu(letter.itemCount)+'</b> આયતો</span>' +
              '<span class="meta-pill meta-pill-page">વિષય '+toGu(letter.range[0])+'–'+toGu(letter.range[1])+'</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="detail-toolbar anim-rise" style="animation-delay:80ms">' +
        '<div class="search-box" role="search">'+ICONS.search+
          '<input class="search-input" id="letterSearch" type="text" value="'+esc(q)+'" placeholder="આ અક્ષરના વિષયો શોધો…" aria-label="આ અક્ષરના વિષયોમાં શોધો" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
          '<button class="search-clear" id="letterClear" type="button" aria-label="શોધ સાફ કરો"'+(q?'':' hidden')+'>'+ICONS.close+'</button>' +
          '<kbd class="search-kbd" aria-hidden="true">/</kbd>' +
        '</div>' +
        '<div class="detail-count" id="letterCount" role="status" aria-live="polite"></div>' +
      '</div>' +
      '<section class="index-section"><div class="cat-grid" id="letterGrid"></div>' +
      '<div class="empty-state" id="letterEmpty" hidden><div class="empty-icon" aria-hidden="true">'+ICONS.searchPlain+'</div><h3 class="empty-title">કોઈ વિષય મળ્યો નથી</h3><p class="empty-text">“<strong id="letterEmptyQ"></strong>” માટે કોઈ મેળ મળ્યો નથી.</p><button class="btn-outline" id="letterEmptyClear" type="button">'+ICONS.close+' શોધ સાફ કરો</button></div></section>' +
      buildLetterPager(ord);
    updateLetterResults(ord, q, Boolean(animate));
    bindSearch('letterSearch','letterClear',null,'letterEmptyClear', function(v){ state.letterQuery=v; history.replaceState(null,'', routeFor('letter',ord,v)); updateLetterResults(ord,v,false); });
  }
  function updateLetterResults(ord, query, animate) {
    var topics = TOPICS_BY_LETTER.get(ord) || [];
    var q = (query||'').trim();
    var grid = document.getElementById('letterGrid');
    var countEl = document.getElementById('letterCount');
    var empty = document.getElementById('letterEmpty');
    var emptyQ = document.getElementById('letterEmptyQ');
    var matched = [];
    topics.forEach(function(t){ var info = searchTopic(t,q); if(!q || info.titleMatch || info.matched.length) matched.push({t:t,info:info}); });
    grid.innerHTML = matched.map(function(x,i){ return topicCardHtml(x.t, x.info, q, animate, i); }).join('');
    grid.hidden = matched.length===0;
    if (countEl) countEl.innerHTML = q ? ('<b>'+toGu(matched.length)+'</b> / '+toGu(topics.length)+' વિષયો') : ('<b>'+toGu(topics.length)+'</b> વિષયો');
    if (empty) { empty.hidden = matched.length!==0; if(emptyQ) emptyQ.textContent=q; }
  }
  function buildLetterPager(ord) {
    var idx = -1; for (var i=0;i<model.letters.length;i++){ if(model.letters[i].ord===ord){ idx=i; break; } }
    var prev = idx>0 ? model.letters[idx-1] : model.letters[model.letters.length-1];
    var next = idx < model.letters.length-1 ? model.letters[idx+1] : model.letters[0];
    return '<nav class="cat-pager" aria-label="અન્ય અક્ષરો">' +
      '<a class="pager-link pager-prev" href="#/letter/'+prev.ord+'"><span class="pager-kicker">← પાછલો અક્ષર</span><span class="pager-title">'+esc(prev.letter)+'</span></a>' +
      '<a class="pager-all" href="#/">'+ICONS.grid+' બધા અક્ષરો</a>' +
      '<a class="pager-link pager-next" href="#/letter/'+next.ord+'"><span class="pager-kicker">આગલો અક્ષર →</span><span class="pager-title">'+esc(next.letter)+'</span></a>' +
      '</nav>';
  }

  /* TOPIC */
  function audioHtml(audio) {
    if (!audio) return '';
    var items = [];
    if (audio.s) items.push({label:'સૂરહનું ઓડિયો', url:audio.s});
    if (audio.j1) items.push({label:'જુઝનું ઓડિયો', url:audio.j1});
    if (audio.j2) items.push({label:'જુઝનું ઓડિયો (વૈકલ્પિક)', url:audio.j2});
    if (!items.length) return '';
    return '<div class="audio-box"><div class="audio-title">'+ICONS.volume+' ઓડિયો સાંભળો</div>' +
      items.map(function(it){ return '<div class="audio-item"><span class="audio-label">'+esc(it.label)+'</span><audio controls preload="none" src="'+esc(it.url)+'"></audio></div>'; }).join('') +
      '</div>';
  }
  function ayahCardHtml(ayah, index) {
    var tags = [];
    if (ayah.st) tags.push('<span class="tag tag-type">'+esc(typeGuj(ayah.st))+'</span>');
    if (ayah.j != null) tags.push('<span class="tag">જુઝ '+toGu(ayah.j)+'</span>');
    if (ayah.r != null) tags.push('<span class="tag">રુકુ '+toGu(ayah.r)+'</span>');
    if (ayah.p != null) tags.push('<span class="tag">પેજ '+toGu(ayah.p)+'</span>');
    if (ayah.sc) tags.push('<span class="tag">સૂરહમાં '+toGu(ayah.sc)+' આયતો</span>');
    if (ayah.sj) tags.push('<span class="tag tag-accent">સજ્દા આયત</span>');
    var notes = ayah.nt ? '<details class="note-box"><summary>નોંધ વાંચો</summary><div class="note-body">'+esc(ayah.nt)+'</div></details>' : '';
    return '<article class="ayah-card'+(index<8?' anim':'')+'" id="ayah-'+ayah.s+'-'+ayah.a+'" style="--i:'+index+'">' +
      '<header class="ayah-head"><div class="ayah-ident">' +
        '<span class="ref-badge" title="સૂરહ '+toGu(ayah.s)+' · આયત '+toGu(ayah.a)+'">'+toGu(ayah.s)+':'+toGu(ayah.a)+'</span>' +
        '<div class="surah-info"><div class="surah-line"><h3 class="surah-guj">'+esc(ayah.sn||('સૂરહ '+ayah.s))+'</h3>' +
        (ayah.sa?'<span class="surah-ar" lang="ar" dir="rtl">'+esc(ayah.sa)+'</span>':'') + '</div>' +
        '<div class="ayah-tags">'+tags.join('')+'</div></div>' +
      '</div></header>' +
      '<div class="ayah-ar" lang="ar" dir="rtl">'+esc(ayah.ar)+'</div>' +
      '<div class="translit-block"><div class="field-label">ઉચ્ચારણ</div><p class="ayah-translit" lang="gu" dir="ltr">'+esc(ayah.tl)+'</p></div>' +
      '<div class="translation-block"><div class="field-label field-label--green">અર્થ</div><p class="ayah-guj" lang="gu">'+esc(ayah.gu)+'</p></div>' +
      notes + audioHtml(ayah.au) + '</article>';
  }
  function renderTopic(n, query, animate) {
    var topic = TOPICS_BY_ID.get(n);
    if (!topic) { renderHome('', true); return; }
    state.view='topic'; state.topicNo=n; state.topicQuery=query||''; state.cameFromIndex = (history.length<=1);
    var letter = LETTERS_BY_ORD.get(topic.ord);
    updateHeader({back: letter ? '#/letter/'+letter.ord : '#/', label: letter?letter.letter:'અક્ષરો'});
    document.title = topic.title + ' — ' + model.meta.title;
    var items = topic.refs.map(function(r){ var a=getAyah(r.s,r.a); return a ? {k:ayahKey(r.s,r.a), a:a} : null; }).filter(Boolean);
    var q = state.topicQuery;
    var letterTopics = (TOPICS_BY_LETTER.get(topic.ord)||[]);
    var pos = -1; for (var i=0;i<letterTopics.length;i++){ if(letterTopics[i].n===n){ pos=i; break; } }
    var prevT = pos>0 ? letterTopics[pos-1] : letterTopics[letterTopics.length-1];
    var nextT = pos < letterTopics.length-1 ? letterTopics[pos+1] : letterTopics[0];

    appEl.innerHTML =
      '<section class="detail-hero anim-rise">' +
        '<div class="breadcrumb"><a href="#/">અક્ષરો</a><span class="breadcrumb-sep" aria-hidden="true">/</span>' +
        (letter?'<a href="#/letter/'+letter.ord+'">'+esc(letter.letter)+'</a><span class="breadcrumb-sep" aria-hidden="true">/</span>':'') +
        '<span class="breadcrumb-current">વિષય '+toGu(topic.n)+'</span></div>' +
        '<div class="detail-head">' +
          '<div class="detail-num" aria-hidden="true"><span class="detail-num-inner">'+toGu(topic.n)+'</span></div>' +
          '<div class="detail-title-wrap">' +
            '<p class="detail-kicker">'+esc(letter?letter.letter:'')+' · વિષય ક્રમ '+toGu(topic.n)+'</p>' +
            '<h1 class="detail-title">'+esc(topic.title)+'</h1>' +
            '<div class="detail-meta">' +
              '<span class="meta-pill"><b>'+toGu(items.length)+'</b> આયતો</span>' +
              (topic.page?'<span class="meta-pill meta-pill-page">પૃષ્ઠ '+esc(topic.page)+'</span>':'') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="detail-toolbar anim-rise" style="animation-delay:80ms">' +
        '<div class="search-box" role="search">'+ICONS.search+
          '<input class="search-input" id="topicSearch" type="text" value="'+esc(q)+'" placeholder="આ વિષયની આયતો, અર્થ કે સંદર્ભ શોધો…" aria-label="આ વિષયની આયતોમાં શોધો" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
          '<button class="search-clear" id="topicClear" type="button" aria-label="ફિલ્ટર સાફ કરો"'+(q?'':' hidden')+'>'+ICONS.close+'</button>' +
          '<kbd class="search-kbd" aria-hidden="true">/</kbd>' +
        '</div>' +
        fontCtlHtml() +
        '<div class="detail-count" id="topicCount" role="status" aria-live="polite"></div>' +
      '</div>' +
      (items.length===0 ? '<div class="empty-state"><div class="empty-icon" aria-hidden="true">'+ICONS.searchPlain+'</div><h3 class="empty-title">આ વિષય માટે આયત સંદર્ભ મળ્યો નથી</h3><p class="empty-text">સ્રોત ફાઈલમાં આ વિષયનો સંદર્ભ અમાન્ય/અધૂરો છે.</p></div>' :
      '<div class="ayah-list" id="ayahList">' + items.map(function(it,i){ return ayahCardHtml(it.a,i); }).join('') + '</div>') +
      '<div class="empty-state" id="topicEmpty" hidden><div class="empty-icon" aria-hidden="true">'+ICONS.searchPlain+'</div><h3 class="empty-title">કોઈ આયત મળી નથી</h3><p class="empty-text">“<strong id="topicEmptyQ"></strong>” માટે કોઈ મેળ મળ્યો નથી.</p><button class="btn-outline" id="topicEmptyClear" type="button">'+ICONS.close+' ફિલ્ટર દૂર કરો</button></div>' +
      '<nav class="cat-pager" aria-label="અન્ય વિષયો">' +
        '<a class="pager-link pager-prev" href="#/topic/'+prevT.n+'"><span class="pager-kicker">← પાછલો વિષય</span><span class="pager-title">'+esc(prevT.title)+'</span></a>' +
        '<a class="pager-all" href="'+(letter?'#/letter/'+letter.ord:'#/')+'">'+ICONS.grid+' '+(letter?esc(letter.letter)+' ના વિષયો':'બધા અક્ષરો')+'</a>' +
        '<a class="pager-link pager-next" href="#/topic/'+nextT.n+'"><span class="pager-kicker">આગલો વિષય →</span><span class="pager-title">'+esc(nextT.title)+'</span></a>' +
      '</nav>';

    var cards = appEl.querySelectorAll('#ayahList .ayah-card');
    state.detailItems = items.map(function(it, i){ return {k:it.k, a:it.a, hay: AYAH_HAY.get(it.k)||'', el: cards[i]}; });
    bindSearch('topicSearch','topicClear',null,'topicEmptyClear', function(v){ state.topicQuery=v; history.replaceState(null,'', routeFor('topic', n, v)); applyTopicFilter(v); });
    applyTopicFilter(q);
    applyFontSize();
  }
  function applyTopicFilter(query) {
    var q=(query||'').trim(); var tokens = tokenize(q);
    var shown=0; for (var i=0;i<state.detailItems.length;i++){ var it=state.detailItems[i]; var ok = !q || matchesTokens(it.hay, tokens); if(it.el) it.el.hidden = !ok; if(ok) shown++; }
    var countEl=document.getElementById('topicCount'); if(countEl) countEl.innerHTML = q ? ('<b>'+toGu(shown)+'</b> / '+toGu(state.detailItems.length)+' આયતો') : ('<b>'+toGu(state.detailItems.length)+'</b> આયતો');
    var empty=document.getElementById('topicEmpty'); if(empty){ empty.hidden = !(q && shown===0); var qel=document.getElementById('topicEmptyQ'); if(qel) qel.textContent=q; }
    var list=document.getElementById('ayahList'); if(list) list.hidden = (q && shown===0);
  }

  /* routing */
  function handleRoute() {
    var route = parseHash();
    window.scrollTo(0,0);
    if (route.view==='topic') { renderTopic(route.n, route.q||'', true); return; }
    if (route.view==='letter') { renderLetter(route.ord, route.q||'', true); return; }
    renderHome(route.q||'', true);
  }

  /* global */
  document.addEventListener('click', function(e){
    var back = e.target && e.target.closest ? e.target.closest('[data-back]') : null;
    if (back && state.cameFromIndex) { e.preventDefault(); history.back(); }
  });
  document.addEventListener('click', function(e){
    var btn = e.target && e.target.closest ? e.target.closest('.font-ctl-btn[data-fs-step]') : null;
    if (btn && !btn.disabled) {
      fsIdx = Math.max(0, Math.min(FS_LEVELS.length - 1, fsIdx + Number(btn.getAttribute('data-fs-step') || 0)));
      applyFontSize();
    }
  });
  document.addEventListener('keydown', function(event){
    var active=document.activeElement; var tag=active&&active.tagName?active.tagName:''; var typing = tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||Boolean(active&&active.isContentEditable);
    if (event.key==='/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      var search=document.querySelector('#homeSearch,#letterSearch,#topicSearch'); if(search){ event.preventDefault(); search.focus(); if(search.select) search.select(); }
      return;
    }
    if (event.key==='Escape' && active && active.classList && active.classList.contains('search-input')) {
      if (active.value) { active.value=''; active.dispatchEvent(new Event('input',{bubbles:true})); } else { active.blur(); }
    }
  });
  var skipLink=document.getElementById('skipLink');
  if (skipLink) { skipLink.addEventListener('click', function(e){ e.preventDefault(); var main=document.getElementById('main'); if(!main) return; try{main.focus({preventScroll:true});}catch(err){main.focus();} main.scrollIntoView({block:'start'}); }); }

  function initFooter(){
    var t=document.getElementById('footerTitle'); if(t) t.textContent=model.meta.title||'';
    var s=document.getElementById('footerSub'); if(s) s.textContent=model.meta.subtitle||'';
    var b=document.getElementById('builtAt'); if(b) { var c=model.meta.counts||{}; b.textContent = toGu(c.topics||0)+' વિષયો · '+toGu(c.items||0)+' આયત સંદર્ભો · '+toGu((model.meta.source&&model.meta.source.files)||91)+' સ્રોત ફાઈલો'; }
  }
  window.addEventListener('hashchange', handleRoute);
  initFooter();
  applyFontSize();
  handleRoute();
})();
