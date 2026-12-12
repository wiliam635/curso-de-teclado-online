/* Louvores Cifrados — interface. Os dados ficam somente no aparelho. */
(function () {
  'use strict';

  var native = window.Native || null; // ponte Android (ausente no navegador)
  var $ = function (sel) { return document.querySelector(sel); };
  var screenEl = $('#screen'), navEl = $('#nav'), overlayEl = $('#overlay'), toastEl = $('#toast');

  /* ---------- Ícones ---------- */
  var P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    music: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    heart: '<path d="M12 20s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.100-8 11-8 11Z"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    gear: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    play: '<path d="M7 5v14l12-7Z"/>',
    file: '<path d="M6 3h8l5 5v13H6Zm8 0v5h5M9 13h7M9 17h7"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16Zm9-13 4 4M13 20h7"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18Z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    share: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.600 10.500 6.800-4M8.600 13.500l6.800 4"/>',
    full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[name] + '</svg>'; }
  function brand(small) {
    return '<div class="brand' + (small ? ' small' : '') + '" role="img" aria-label="Louvores Cifrados">' +
      '<svg viewBox="0 0 64 70"><path class="pick" d="M32 68C18 54 4 36 4 21C4 8 16 3 32 3s28 5 28 18c0 15-14 33-28 47Z"/>' +
      '<ellipse class="note" cx="27" cy="38" rx="7" ry="5.5"/><path class="stem" stroke-linecap="round" d="M34 38V15c3 7 11 7 11 15"/></svg>' +
      '<span class="words"><strong>Louvores</strong><small>cifrados</small></span></div>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- Dados ---------- */
  var STORE = 'adorechords.v1';
  var SAMPLES = [
    {
      id: 'exemplo-amazing', title: 'Amazing Grace', artist: 'John Newton (domínio público)', key: 'G',
      text: '[Verso 1]\nG              G7       C        G\nAmazing grace, how sweet the sound\n                         D\nThat saved a wretch like me\nG           G7        C         G\nI once was lost, but now am found\n      Em       D      G\nWas blind, but now I see\n\n[Verso 2]\nG                 G7        C           G\n\'Twas grace that taught my heart to fear\n                          D\nAnd grace my fears relieved\nG            G7        C       G\nHow precious did that grace appear\n    Em       D       G\nThe hour I first believed'
    },
    {
      id: 'exemplo-guia', title: 'Guia rápido', artist: 'Louvores Cifrados', key: 'C',
      text: '[Intro]\nC  G/B  Am7  F7M\n\n[Verso]\nC                      Am7\nToque num acorde para ver o desenho\nF7M                    G4  G\nUse os botões de tom e de letra\n\n[Refrão]\nC           G/B         Am7\nAperte o play e a tela rola sozinha\nF7M            G             C\nSuas mãos ficam livres para tocar'
    }
  ];
  var DEFAULTS = { dark: false, font: 14, instrument: 'teclado', keepAwake: true, pdfWidth: '34', theme: 'vinho', themeMain: '#6e1e3a', themeAccent: '#e0ac45' };

  function cleanSong(s) {
    if (!s || typeof s.title !== 'string' || typeof s.text !== 'string') return null;
    var num = function (v, min, max, d) { v = Number(v); return isFinite(v) ? Math.min(max, Math.max(min, v)) : d; };
    return {
      id: /^[\w-]{1,64}$/.test(s.id) ? s.id : uid(),
      title: s.title.slice(0, 200) || 'Sem título',
      artist: String(s.artist || '').slice(0, 200),
      key: /^[A-G][#b]?m?$/.test(s.key) ? s.key : '',
      text: s.text.slice(0, 60000),
      fav: !!s.fav,
      tr: Math.round(num(s.tr, -11, 11, 0)),
      capo: Math.round(num(s.capo, 0, 11, 0)),
      simple: !!s.simple,
      speed: num(s.speed, 0.1, 4, 1),
      font: s.font ? num(s.font, 10, 30, 14) : 0,
      updated: num(s.updated, 0, 1e15, Date.now())
    };
  }
  function cleanSet(l) {
    if (!l || typeof l.name !== 'string' || !Array.isArray(l.songs)) return null;
    return {
      id: /^[\w-]{1,64}$/.test(l.id) ? l.id : uid(),
      name: l.name.slice(0, 120) || 'Setlist',
      songs: l.songs.filter(function (x) { return typeof x === 'string'; })
    };
  }

  function loadData() {
    var raw = null;
    try { raw = native ? native.load() : localStorage.getItem(STORE); } catch (e) { /* segue com dados novos */ }
    if (raw) {
      try {
        var d = JSON.parse(raw);
        return {
          songs: (d.songs || []).map(cleanSong).filter(Boolean),
          setlists: (d.setlists || []).map(cleanSet).filter(Boolean),
          settings: Object.assign({}, DEFAULTS, d.settings)
        };
      } catch (e) {
        // preserva o arquivo ilegível antes de recomeçar
        try { if (native) native.backupCorrupt(); else localStorage.setItem(STORE + '.corrompido', raw); } catch (x) { /* nada a fazer */ }
      }
    }
    var songs = SAMPLES.map(cleanSong);
    return {
      songs: songs,
      setlists: [{ id: 'exemplo-set', name: 'Culto de domingo (exemplo)', songs: songs.map(function (s) { return s.id; }) }],
      settings: Object.assign({}, DEFAULTS)
    };
  }

  var data = loadData();
  var saveTimer = null;
  function flush() {
    if (saveTimer === null) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    var json = JSON.stringify(data);
    try {
      var ok = true;
      if (native) ok = native.save(json); else localStorage.setItem(STORE, json);
      if (!ok) toast('Não foi possível salvar. Verifique o espaço livre.');
    } catch (e) { toast('Não foi possível salvar. Verifique o espaço livre.'); }
  }
  function save() {
    if (saveTimer !== null) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  }
  function songById(id) { return data.songs.find(function (s) { return s.id === id; }); }
  function setById(id) { return data.setlists.find(function (s) { return s.id === id; }); }

  /* ---------- Navegação ---------- */
  var stack = [{ name: 'search', query: '' }];
  function current() { return stack[stack.length - 1]; }
  function go(view) { remember(); stack.push(view); render(); }
  function tab(name) { stopScroll(); setStage(false); stack = [{ name: name, query: '' }]; render(); }
  function pop() { stack.pop(); if (!stack.length) stack = [{ name: 'search', query: '' }]; render(); }
  function remember() {
    var s = screenEl.querySelector('.scroll');
    if (s) current().top = s.scrollTop;
  }

  var NAV = [
    ['library', 'Cifras', 'music'], ['favorites', 'Favoritas', 'heart'], ['search', 'Busca', 'search'],
    ['setlists', 'Setlist', 'folder'], ['settings', 'Ajustes', 'gear']
  ];
  function renderNav() {
    var root = stack[0].name;
    navEl.innerHTML = NAV.map(function (n) {
      return '<button data-act="tab" data-id="' + n[0] + '" class="' + (root === n[0] ? 'on' : '') + '">' +
        icon(n[2]) + '<span>' + n[1] + '</span></button>';
    }).join('');
  }

  function render() {
    var v = current();
    stopScroll();
    if (v.name !== 'song') setStage(false);
    VIEWS[v.name](v);
    renderNav();
    applyTheme();
    if (native) {
      native.setViewer(v.name === 'song');
      native.keepAwake(v.name === 'song' && data.settings.keepAwake);
    }
    var s = screenEl.querySelector('.scroll');
    if (s) s.scrollTop = v.top || 0;
  }

  /* ---------- Cores do tema ---------- */
  var THEMES = [
    ['vinho', 'Vinho e dourado', '#6e1e3a', '#e0ac45'], ['azul', 'Azul', '#1f4e8c', '#ffc857'],
    ['verde', 'Verde', '#1d6a4b', '#f2c14e'], ['grafite', 'Grafite', '#3a3f47', '#ffb703'],
    ['roxo', 'Roxo', '#5b2a86', '#f4c95d'], ['laranja', 'Laranja', '#b5471b', '#ffd166']
  ];
  function hexRgb(h) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(h || ''));
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  function mix(hex, to, amount) { // amount = quanto da cor "to" entra na mistura
    var a = hexRgb(hex), b = hexRgb(to);
    return '#' + [0, 1, 2].map(function (i) {
      return ('0' + Math.round(a[i] * (1 - amount) + b[i] * amount).toString(16)).slice(-2);
    }).join('');
  }
  /** Gera todas as cores a partir da cor principal e do destaque. */
  function palette(main, accent, dark) {
    var W = '#ffffff', K = '#000000';
    if (!dark) return {
      '--bg': mix(main, W, .94), '--surface': mix(main, W, .985), '--soft': mix(main, W, .88), '--line': mix(main, W, .8),
      '--text': mix(main, K, .75), '--ink': mix(main, K, .75), '--muted': mix(main, '#808080', .55),
      '--primary': main, '--primary-soft': mix(main, W, .85), '--on-primary': '#ffffff',
      '--gold': accent, '--gold-text': mix(accent, K, .45),
      '--nav-bg': main, '--nav-text': mix(main, W, .75), '--nav-on': accent
    };
    return {
      '--bg': mix(main, K, .82), '--surface': mix(main, K, .72), '--soft': mix(main, K, .58), '--line': mix(main, K, .42),
      '--text': mix(main, W, .93), '--ink': mix(main, W, .93), '--muted': mix(main, W, .65),
      '--primary': accent, '--primary-soft': mix(accent, K, .72), '--on-primary': mix(main, K, .7),
      '--gold-text': accent, '--nav-bg': mix(main, K, .55), '--nav-text': mix(main, W, .7), '--nav-on': accent
    };
  }
  function themeColors() {
    var st = data.settings, found = THEMES.filter(function (t) { return t[0] === st.theme; })[0];
    var main = found ? found[2] : st.themeMain, accent = found ? found[3] : st.themeAccent;
    if (!hexRgb(main) || !hexRgb(accent)) { main = THEMES[0][2]; accent = THEMES[0][3]; }
    return { main: main, accent: accent, custom: !found || st.theme !== 'vinho' };
  }
  function applyTheme() {
    var dark = !!data.settings.dark, c = themeColors(), style = document.body.style, bars = null;
    document.body.classList.toggle('dark', dark);
    ['--bg', '--surface', '--soft', '--line', '--text', '--ink', '--muted', '--primary', '--primary-soft', '--on-primary',
      '--gold', '--gold-text', '--nav-bg', '--nav-text', '--nav-on'].forEach(function (k) { style.removeProperty(k); });
    if (c.custom) {
      var p = palette(c.main, c.accent, dark);
      Object.keys(p).forEach(function (k) { style.setProperty(k, p[k]); });
      bars = p;
    }
    if (native) {
      var top = !/^(search|edit)$/.test(current().name);
      if (native.setBarColors) native.setBarColors(bars ? bars['--bg'] : '', bars ? bars['--surface'] : '', bars ? bars['--nav-bg'] : '');
      native.setTheme(dark, top);
    }
  }
  function themeCard(st) {
    return '<div class="card"><h2>Cores do tema</h2><div class="swatches">' + THEMES.map(function (t) {
      return '<button class="swatch' + (st.theme === t[0] ? ' on' : '') + '" data-act="theme" data-id="' + t[0] + '" aria-label="' + t[1] +
        '"><i style="background:' + t[2] + '"></i><i style="background:' + t[3] + '"></i><span>' + t[1] + '</span></button>';
    }).join('') + '<button class="swatch' + (st.theme === 'custom' ? ' on' : '') + '" data-act="theme" data-id="custom" aria-label="Personalizada"><i style="background:' +
      esc(st.themeMain) + '"></i><i style="background:' + esc(st.themeAccent) + '"></i><span>Personalizada</span></button></div>' +
      '<div class="cols"><label class="field">Cor principal<input type="color" data-color="themeMain" value="' + esc(st.themeMain) + '"></label>' +
      '<label class="field">Destaque<input type="color" data-color="themeAccent" value="' + esc(st.themeAccent) + '"></label></div></div>';
  }

  function songItem(s, extra) {
    return '<div class="item"><button class="main" data-act="open" data-id="' + s.id + '"><strong>' + esc(s.title) +
      '</strong><small>' + esc(s.artist || 'Artista não informado') + '</small></button>' +
      (s.key ? '<span class="badge">' + esc(Core.transposeKey(s.key, s.tr)) + '</span>' : '') + (extra || '') + '</div>';
  }
  function byTitle(a, b) { return a.title.localeCompare(b.title, 'pt'); }

  var VIEWS = {};

  /* ---------- Busca ---------- */
  VIEWS.search = function (v) {
    screenEl.innerHTML = '<div class="scroll"><div class="page home">' + brand() +
      '<div class="searchrow"><div class="searchbox">' + icon('search') +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Qual música você quer tocar hoje?" value="' + esc(v.query) + '"></div>' +
      '<button class="mic" data-act="voice" aria-label="Buscar por voz">' + icon('mic') + '</button></div>' +
      '<div id="results"></div></div></div>';
    var input = $('#q');
    input.addEventListener('input', function () { v.query = input.value; results(v); });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      input.blur();
      if (v.query.trim() && !Core.searchSongs(data.songs, v.query).length) webSearch(v.query);
    });
    results(v);
  };
  function results(v) {
    var q = v.query.trim();
    screenEl.querySelector('.home').classList.toggle('searching', !!q);
    if (!q) {
      $('#results').innerHTML = '<p class="hint">Digite o nome da música ou artista. Se a cifra ainda não estiver salva, busque na internet e importe.</p>' +
        '<div class="homeactions"><button class="btn soft" data-act="new">' + icon('plus') + 'Nova cifra</button>' +
        '<button class="btn soft" data-act="pdf">' + icon('file') + 'Importar PDF</button>' +
        '<button class="btn soft" data-act="site">' + icon('music') + 'Biblioteca do site</button>' +
        '<button class="btn soft" data-act="web">' + icon('globe') + 'Buscar na internet</button></div>';
      return;
    }
    var found = Core.searchSongs(data.songs, q);
    var site = loadCatalog() ? siteSearch(q, 40).filter(function (it) { return !siteHave(it); }).slice(0, 12) : [];
    v.found = site;
    $('#results').innerHTML = '<div class="list">' + found.map(function (s) { return songItem(s); }).join('') + '</div>' +
      (found.length ? '' : '<p class="hint">Nenhuma cifra salva com esse nome.</p>') +
      (site.length ? '<h2 class="subh">Na biblioteca do site</h2><div class="list">' + site.map(function (it, i) {
        return '<div class="item"><button class="main" data-act="site-get" data-id="' + i + '"><strong>' + esc(it[1]) + '</strong><small>' +
          esc(it[2] || 'Artista não informado') + (it[3] ? ' · ' + esc(it[3]) : '') + '</small></button><span class="badge">Baixar</span></div>';
      }).join('') + '</div>' : '') +
      '<button class="btn block" data-act="site">' + icon('music') + 'Procurar na biblioteca do site</button>' +
      '<button class="btn soft block" data-act="web">' + icon('globe') + 'Buscar na internet</button>' +
      '<button class="btn soft block" data-act="new">' + icon('plus') + 'Criar esta cifra</button>' +
      '<button class="btn soft block" data-act="pdf">' + icon('file') + 'Importar PDF</button>';
  }
  function webSearch(q) {
    q = (q || '').trim();
    if (native) native.searchWeb(q);
    else window.open('https://duckduckgo.com/?q=' + encodeURIComponent((q + ' cifra').trim()), '_blank', 'noopener');
  }

  /* ---------- Biblioteca e favoritas ---------- */
  function libraryView(onlyFav) {
    var songs = data.songs.filter(function (s) { return !onlyFav || s.fav; }).sort(byTitle);
    screenEl.innerHTML = '<div class="brandbar">' + brand(true) + '</div><div class="scroll"><div class="page"><div class="head"><h1>' +
      (onlyFav ? 'Favoritas' : 'Minhas cifras') + '</h1>' +
      (onlyFav ? '' : '<button class="btn soft" data-act="pdf">' + icon('file') + 'PDF</button><button class="btn" data-act="new">' + icon('plus') + 'Nova</button>') + '</div>' +
      (songs.length ? '<div class="list">' + songs.map(function (s) { return songItem(s); }).join('') + '</div>'
        : '<div class="empty">' + (onlyFav ? 'Toque no coração dentro de uma cifra para guardá-la aqui.'
          : 'Você ainda não tem cifras.<br><button class="btn" data-act="web">' + icon('globe') + 'Buscar na internet</button>') + '</div>') +
      '</div></div>';
  }
  VIEWS.library = function () { libraryView(false); };
  VIEWS.favorites = function () { libraryView(true); };

  /* ---------- Setlists ---------- */
  VIEWS.setlists = function () {
    screenEl.innerHTML = '<div class="brandbar">' + brand(true) + '</div><div class="scroll"><div class="page"><div class="head"><h1>Setlists</h1>' +
      '<button class="btn" data-act="set-new">' + icon('plus') + 'Nova</button></div>' +
      '<button class="btn soft block" data-act="import">' + icon('folder') + 'Carregar setlist salva</button>' +
      (data.setlists.length ? '<div class="list">' + data.setlists.map(function (l) {
        return '<div class="item"><button class="main" data-act="set-open" data-id="' + l.id + '"><strong>' + esc(l.name) +
          '</strong><small>' + l.songs.length + (l.songs.length === 1 ? ' música' : ' músicas') + '</small></button></div>';
      }).join('') + '</div>' : '<div class="empty">Monte o repertório do culto, ensaio ou show na ordem em que será tocado.</div>') +
      '</div></div>';
  };

  VIEWS.setlist = function (v) {
    var l = setById(v.id);
    if (!l) return pop();
    l.songs = l.songs.filter(songById);
    screenEl.innerHTML = '<div class="brandbar">' + brand(true) + '</div><div class="scroll"><div class="page">' +
      '<div class="head"><button class="iconbtn" data-act="back" aria-label="Voltar">' + icon('back') + '</button><h1>' + esc(l.name) + '</h1>' +
      '<button class="iconbtn" data-act="set-menu" aria-label="Opções da setlist">' + icon('more') + '</button></div>' +
      '<div class="cols">' + (l.songs.length ? '<button class="btn" data-act="set-play" data-i="0">' + icon('play') + 'Tocar</button>' : '') +
      '<button class="btn soft" data-act="set-add">' + icon('plus') + 'Adicionar</button></div>' +
      (l.songs.length ? '<div class="list">' + l.songs.map(function (id, i) {
        var s = songById(id);
        return '<div class="item"><button class="main" data-act="set-play" data-i="' + i + '"><strong>' + (i + 1) + '. ' + esc(s.title) +
          '</strong><small>' + esc(s.artist) + (s.key ? ' · Tom ' + esc(Core.transposeKey(s.key, s.tr)) : '') + '</small></button>' +
          '<button class="iconbtn" data-act="set-up" data-i="' + i + '" aria-label="Subir"' + (i ? '' : ' disabled') + '>' + icon('up') + '</button>' +
          '<button class="iconbtn" data-act="set-down" data-i="' + i + '" aria-label="Descer"' + (i < l.songs.length - 1 ? '' : ' disabled') + '>' + icon('down') + '</button>' +
          '<button class="iconbtn" data-act="set-remove" data-i="' + i + '" aria-label="Remover da setlist">' + icon('x') + '</button></div>';
      }).join('') + '</div>' : '<div class="empty">Esta setlist está vazia.</div>') + '</div></div>';
  };

  /* ---------- Cifra ---------- */
  function songContext() {
    var v = current();
    if (v.name !== 'song') return null;
    var l = v.setId ? setById(v.setId) : null;
    var id = l ? l.songs[v.index] : v.id;
    return { view: v, set: l, song: songById(id) };
  }

  function shownKey(s) { return Core.transposeKey(s.key, s.tr); }
  function displayChord(chord, s) {
    var sounding = shownKey(s);
    var shapeKey = Core.transposeKey(sounding, -s.capo);
    var steps = s.tr - s.capo;
    var out = Core.transposeChord(chord, steps, Core.useFlats(shapeKey));
    return s.simple ? Core.simplifyChord(out) : out;
  }

  VIEWS.song = function () {
    var c = songContext();
    if (!c || !c.song) return pop();
    var s = c.song, l = c.set, v = c.view;
    var font = s.font || data.settings.font;
    var dots = '';
    if (l && l.songs.length > 1 && l.songs.length <= 20) {
      dots = '<div class="dots">' + l.songs.map(function (_, i) { return '<i class="' + (i === v.index ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    }
    screenEl.innerHTML = '<div class="brandbar">' + brand(true) + '</div>' +
      '<div class="toolbar"><div class="group"><button class="iconbtn" data-act="tr" data-i="-1" aria-label="Baixar meio tom">' + icon('minus') + '</button>' +
      '<button class="tone" data-act="tr-reset" aria-label="Voltar ao tom original"><small>Tom</small><strong>' + esc(shownKey(s) || (s.tr > 0 ? '+' + s.tr : s.tr)) + '</strong></button>' +
      '<button class="iconbtn" data-act="tr" data-i="1" aria-label="Subir meio tom">' + icon('plus') + '</button></div>' +
      '<div class="group"><button class="iconbtn small-t" data-act="font" data-i="-1" aria-label="Diminuir letra">T</button><span class="fontval">' + font + '</span>' +
      '<button class="iconbtn big-t" data-act="font" data-i="1" aria-label="Aumentar letra">T</button>' +
      '<button class="pillbtn' + (s.simple ? ' on' : '') + '" data-act="simple-bar" aria-pressed="' + !!s.simple + '" aria-label="Simplificar acordes">' + (s.simple ? 'Acordes completos' : 'Simplificar') + '</button>' +
      '<button class="iconbtn' + (data.settings.dark ? ' on' : '') + '" data-act="dark" aria-label="Modo escuro">' + icon('moon') + '</button></div></div>' +
      '<div class="scroll" id="songscroll"><div class="page songpage">' +
      '<div class="songtop songnav-extra"><button class="btn" data-act="back">' + icon('back') + 'Voltar</button><span class="grow"></span>' +
      '<button class="iconbtn' + (s.fav ? ' fav' : '') + '" data-act="fav" aria-label="Favoritar">' + icon('heart') + '</button>' +
      '<button class="iconbtn" data-act="edit" data-id="' + s.id + '" aria-label="Editar cifra">' + icon('pen') + '</button>' +
      '<button class="iconbtn" data-act="song-menu" aria-label="Mais opções">' + icon('more') + '</button>' +
      (l ? '<span class="pos">' + (v.index + 1) + ' de ' + l.songs.length + '</span>' : '') + '</div>' +
      '<div class="songtitle">' + esc(s.title) + '</div><div class="artist">' + esc(s.artist) + '</div><div class="badges">' +
      (s.key ? '<span class="badge">Tom: ' + esc(shownKey(s)) + '</span>' : '') +
      (s.capo ? '<span class="badge">Capo ' + s.capo + 'ª casa</span>' : '') +
      (s.simple ? '<span class="badge">Simplificada</span>' : '') + '</div>' + dots +
      '<div class="chart" id="chart" style="font-size:' + font + 'px"></div>' +
      (l ? '<div class="setnav">' + (v.index > 0 ? '<button class="btn soft" data-act="step" data-i="-1">Anterior</button>' : '') +
        (v.index < l.songs.length - 1 ? '<button class="btn" data-act="step" data-i="1">Próxima</button>' : '') + '</div>' : '') +
      '</div></div>' +
      '<div class="playbar"><button class="pbtn" data-act="speed" data-i="-1" aria-label="Rolar mais devagar">−</button>' +
      '<span class="pval"><small>Velocidade</small><strong id="speedval">' + speedLabel(s) + '</strong></span>' +
      '<button class="pbtn" data-act="speed" data-i="1" aria-label="Rolar mais rápido">+</button>' +
      '<button class="pbtn pplay" id="playbtn" data-act="scroll" aria-label="Rolagem automática">' + icon('play') + '</button></div>' +
      (document.body.classList.contains('stage') ? '<button class="iconbtn on stage-exit" data-act="stage" aria-label="Sair do modo palco">' + icon('x') + '</button>' : '');
    drawChart(s);
    bindSongGestures();
  };

  function speedLabel(s) { return Math.round(s.speed * 100) + '%'; }

  function chordHtml(line) {
    return line.split(/(\s+)/).map(function (tok) {
      var m = /^([(\[|]*)(.*?)([\])|,;]*)$/.exec(tok);
      var core = m[2], post = m[3];
      while (post.charAt(0) === ')' && core.split('(').length > core.split(')').length) { core += ')'; post = post.slice(1); }
      if (/^\s*$/.test(tok)) return esc(tok);
      // largura fixa em colunas: o negrito pode ser mais largo, mas nunca empurra o resto da linha
      var inner = Core.isChord(core)
        ? esc(m[1]) + '<span class="chord" data-act="chord" data-id="' + esc(core) + '">' + esc(core) + '</span>' + esc(post)
        : esc(tok);
      return '<span class="cw" style="width:' + tok.length + 'ch"><b>' + inner + '</b></span>';
    }).join('');
  }

  function drawChart(s) {
    var chart = $('#chart');
    var map = function (line) { return Core.mapChords(line, function (c) { return displayChord(c, s); }); };
    chart.innerHTML = Core.parse(s.text).map(function (b) {
      if (b.type === 'blank') return '<div class="gap"></div>';
      if (b.type === 'section') return '<div class="section"><span>' + esc(b.text) + '</span></div>';
      var hasChords = !!b.chords, hasLyric = b.lyric !== undefined;
      return '<div class="block">' + Core.segmentPair(hasChords ? map(b.chords) : '', b.lyric || '').map(function (r) {
        return '<span class="seg">' + (hasChords ? '<span class="line chords">' + chordHtml(r[0]) + '</span>' : '') +
          (hasLyric ? '<span class="line">' + esc(r[1]) + '</span>' : '') + '</span>';
      }).join('') + '</div>';
    }).join('') || '<div class="empty">Cifra vazia. Toque no lápis para editar.</div>';
  }

  function redraw() {
    var s = screenEl.querySelector('.scroll');
    var top = s ? s.scrollTop : 0;
    var playing = scrolling !== null;
    current().top = top;
    render();
    if (playing) startScroll();
  }

  function stepSong(delta) {
    var c = songContext();
    if (!c || !c.set) return false;
    var i = c.view.index + delta;
    if (i < 0 || i >= c.set.songs.length) return false;
    c.view.index = i;
    c.view.top = 0;
    render();
    return true;
  }

  function bindSongGestures() {
    var el = $('#songscroll'), x = 0, y = 0, t = 0;
    el.addEventListener('touchstart', function (e) {
      x = e.touches[0].clientX; y = e.touches[0].clientY; t = e.touches.length === 1 ? Date.now() : 0;
      touching = true;
    }, { passive: true });
    el.addEventListener('touchend', function (e) {
      touching = false;
      var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (t && Date.now() - t < 600 && Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) stepSong(dx < 0 ? 1 : -1);
    }, { passive: true });
    el.addEventListener('touchcancel', function () { touching = false; }, { passive: true });
  }

  /* ---------- Rolagem automática ---------- */
  var scrolling = null, touching = false, holdUntil = 0;
  function startScroll() {
    var el = $('#songscroll');
    if (!el) return;
    stopScroll();
    var pos = el.scrollTop, last = null;
    function tick(now) {
      var c = songContext();
      if (!c || !el.isConnected) return stopScroll();
      var dt = last === null ? 0 : Math.min(0.5, (now - last) / 1000);
      last = now;
      if (touching || !overlayEl.hidden || now < holdUntil || Math.abs(el.scrollTop - pos) > 3) {
        pos = el.scrollTop; // respeita o ajuste manual
      } else {
        pos += dt * 16 * c.song.speed * ((c.song.font || data.settings.font) / 14);
        el.scrollTop = pos;
        if (pos >= el.scrollHeight - el.clientHeight - 1) return stopScroll();
      }
      scrolling = requestAnimationFrame(tick);
    }
    scrolling = requestAnimationFrame(tick);
    playIcon(true);
  }
  function stopScroll() {
    if (scrolling === null) return;
    cancelAnimationFrame(scrolling);
    scrolling = null;
    playIcon(false);
  }
  function playIcon(on) {
    var b = $('#playbtn');
    if (!b) return;
    b.innerHTML = icon(on ? 'pause' : 'play');
    b.classList.toggle('on', on);
  }
  function toggleScroll() { if (scrolling === null) startScroll(); else stopScroll(); }

  function setStage(on) {
    if (document.body.classList.contains('stage') === on) return;
    document.body.classList.toggle('stage', on);
    if (native) native.fullscreen(on);
  }

  /* ---------- Editor ---------- */
  VIEWS.edit = function (v) {
    var s = v.id ? songById(v.id) : null;
    if (!v.draft) v.draft = s ? { title: s.title, artist: s.artist, key: s.key, text: s.text }
      : { title: v.title || '', artist: '', key: '', text: v.text || '' };
    var d = v.draft;
    var keys = [''].concat(['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']);
    keys = keys.concat(['Cm', 'C#m', 'Dm', 'D#m', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm']);
    if (keys.indexOf(d.key) < 0) keys.push(d.key);
    screenEl.innerHTML = '<div class="scroll"><div class="page"><div class="head"><button class="iconbtn" data-act="back" aria-label="Voltar">' + icon('back') +
      '</button><h1>' + (s ? 'Editar cifra' : 'Nova cifra') + '</h1><button class="btn" data-act="save-song">Salvar</button></div>' +
      '<label class="field">Título<input id="f-title" maxlength="200" value="' + esc(d.title) + '"></label>' +
      '<div class="cols"><label class="field">Artista<input id="f-artist" maxlength="200" value="' + esc(d.artist) + '"></label>' +
      '<label class="field narrow">Tom<select id="f-key">' + keys.map(function (k) {
        return '<option value="' + esc(k) + '"' + (k === d.key ? ' selected' : '') + '>' + (k || 'Auto') + '</option>';
      }).join('') + '</select></label></div>' +
      '<label class="field">Cifra (acordes na linha acima da letra, ou no formato [C]letra)<textarea id="f-text" spellcheck="false" autocapitalize="off" wrap="off" placeholder="[Verso]&#10;C              G&#10;Escreva ou cole a cifra aqui">' + esc(d.text) + '</textarea></label>' +
      '<button class="btn soft block" data-act="paste">Colar da área de transferência</button>' +
      (s ? '<button class="btn danger block" data-act="delete-song">Excluir cifra</button>' : '') + '</div></div>';
    ['title', 'artist', 'key', 'text'].forEach(function (f) {
      $('#f-' + f).addEventListener('input', function (e) { d[f] = e.target.value; v.dirty = true; });
    });
  };

  function saveSong() {
    var v = current(), d = v.draft;
    if (!d.title.trim()) { toast('Dê um título para a cifra.'); $('#f-title').focus(); return; }
    var text = Core.normalizeText(d.text);
    var s = v.id ? songById(v.id) : null;
    var key = d.key || Core.detectKey(text);
    if (s) {
      if (key !== s.key) s.tr = 0;
      Object.assign(s, { title: d.title.trim(), artist: d.artist.trim(), key: key, text: text, updated: Date.now() });
      save();
      pop();
    } else {
      s = cleanSong({ id: uid(), title: d.title.trim(), artist: d.artist.trim(), key: key, text: text });
      data.songs.push(s);
      save();
      stack.pop();
      go({ name: 'song', id: s.id });
    }
    toast('Cifra salva.');
  }

  /* ---------- Ajustes e backup ---------- */
  VIEWS.settings = function () {
    var st = data.settings;
    screenEl.innerHTML = '<div class="brandbar">' + brand(true) + '</div><div class="scroll"><div class="page"><h1>Ajustes</h1>' +
      '<div class="card"><label class="switch"><span>Modo escuro</span><input type="checkbox" data-set="dark"' + (st.dark ? ' checked' : '') + '></label>' +
      '<label class="switch"><span>Manter a tela ligada na cifra</span><input type="checkbox" data-set="keepAwake"' + (st.keepAwake ? ' checked' : '') + '></label>' +
      '<label class="field">Linhas das cifras importadas de PDF<select data-set="pdfWidth">' +
      [['28', 'Muito curtas (28 letras)'], ['34', 'Curtas (34 letras)'], ['42', 'Médias (42 letras)'], ['0', 'Como no PDF']].map(function (o) {
        return '<option value="' + o[0] + '"' + (String(st.pdfWidth) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field">Diagrama dos acordes<select data-set="instrument">' + INSTRUMENTS.map(function (i) {
        return '<option value="' + i[0] + '"' + (st.instrument === i[0] ? ' selected' : '') + '>' + i[1] + '</option>';
      }).join('') + '</select></label></div>' +
      themeCard(st) +
      '<div class="card"><h2>Backup</h2><p>Suas cifras ficam neste aparelho. Exporte um arquivo para guardar ou levar para outro celular.</p>' +
      '<button class="btn block" data-act="export">Exportar tudo</button><button class="btn soft block" data-act="import">Importar backup, TXT ou PDF</button></div>' +
      '<div class="card"><h2>Pedal Bluetooth</h2><p>Pareie o pedal nas configurações do Android. Na cifra: setas para cima/baixo ou Page Up/Down rolam a página; setas laterais trocam de música; Espaço ou Enter liga a rolagem automática.</p></div>' +
      '<div class="card"><h2>Louvores Cifrados</h2><p>Versão ' + esc(native ? native.version() : 'web') + ' · sem anúncios, sem conta. Funciona sem internet.</p></div></div></div>';
    screenEl.querySelectorAll('[data-set]').forEach(function (el) {
      el.addEventListener('change', function () {
        st[el.dataset.set] = el.type === 'checkbox' ? el.checked : el.value;
        save();
        applyTheme();
      });
    });
    screenEl.querySelectorAll('[data-color]').forEach(function (el) {
      el.addEventListener('input', function () {
        if (!hexRgb(el.value)) return;
        st[el.dataset.color] = el.value;
        st.theme = 'custom';
        save();
        applyTheme();
        screenEl.querySelectorAll('.swatch').forEach(function (b) { b.classList.toggle('on', b.dataset.id === 'custom'); });
      });
    });
  };

  function exportPayload(songs, setlists) {
    return JSON.stringify({ app: 'adorechords', version: 1, songs: songs, setlists: setlists }, null, 1);
  }
  function fileName(base) {
    return (base.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'cifras') + '.adore.json';
  }
  function download(name, content) {
    var a = document.createElement('a');
    a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(content);
    a.download = name;
    a.click();
  }
  function shareData(name, songs, setlists) {
    var content = exportPayload(songs, setlists);
    if (native) native.shareFile(fileName(name), content);
    else if (window.webShare) window.webShare(content);
    else download(fileName(name), content);
  }

  function importText(text, name) {
    var d = null;
    try { d = JSON.parse(text); } catch (e) { d = null; }
    if (!d || d.app !== 'adorechords') {
      if (/^\s*\{\s*"/.test(text)) { toast('Este arquivo não é um backup do Louvores Cifrados.'); return; }
      var fromSite = Core.siteText(text);
      var song = fromSite && fromSite.text.trim() ? fromSite : Core.textSong(name, text);
      openImported(song.title || String(name || '').replace(/\.[a-z0-9]{1,5}$/i, ''), song.text, song.artist, song.key);
      return;
    }
    var songs = (Array.isArray(d.songs) ? d.songs : []).map(cleanSong).filter(Boolean);
    var sets = (Array.isArray(d.setlists) ? d.setlists : []).map(cleanSet).filter(Boolean);
    sheet('<h2>Importar arquivo</h2><p>' + songs.length + ' cifra(s) e ' + sets.length +
      ' setlist(s). Itens que você já tem serão atualizados; nada será apagado.</p><button class="btn block" id="confirm">Importar</button>' +
      '<button class="btn soft block" data-act="close">Cancelar</button>');
    $('#confirm').onclick = function () {
      merge(data.songs, songs);
      merge(data.setlists, sets);
      save();
      closeSheet();
      tab(sets.length ? 'setlists' : 'library');
      toast('Importação concluída.');
    };
  }
  function merge(target, incoming) {
    incoming.forEach(function (item) {
      var i = target.findIndex(function (t) { return t.id === item.id; });
      if (i >= 0) target[i] = item; else target.push(item);
    });
  }

  /** Vários arquivos de texto escolhidos de uma vez. */
  function importTexts(files, skipped) {
    skipped = skipped || 0;
    var songs = [];
    files.forEach(function (f) {
      var text = String(f.text || '');
      if (/^\s*\{/.test(text)) { skipped++; return; } // backups são importados um por vez
      var song = Core.textSong(f.name, text);
      if (song.text.trim()) songs.push(song); else skipped++;
    });
    if (!songs.length) {
      sheet('<h2>Nada para importar</h2><p>Escolha arquivos TXT. Backups e PDFs são importados um por vez.</p>' +
        '<button class="btn block" data-act="close">Entendi</button>');
      return;
    }
    offerCollection(songs, songs.length + (songs.length === 1 ? ' cifra encontrada' : ' cifras encontradas'),
      skipped ? skipped + (skipped === 1 ? ' arquivo foi ignorado' : ' arquivos foram ignorados') +
        ' (PDF, backup ou vazio).' : '');
  }

  function openImported(title, text, artist, knownKey) {
    closeSheet();
    var site = Core.siteText(text);
    if (site && site.text.trim()) {
      title = site.title || title; artist = site.artist || artist; knownKey = site.key || knownKey; text = site.text;
    }
    var clean = Core.normalizeText(String(text || '').slice(0, 60000)).replace(/^\n+/, '');
    if (!clean.trim()) { toast('Não encontrei texto para importar.'); return; }
    var key = knownKey || '';
    clean = clean.replace(/^[ \t]*tom[ \t]*:[ \t]*([A-G][#b]?m?)[ \t]*(?:\n+|$)/im, function (_, k) { key = k; return ''; });
    title = artist ? [String(title || '')] : String(title || '').split(/\s+[-|–—]\s+/);
    var view = { name: 'edit', title: (title[0] || '').replace(/\s*\(?cifra.*$/i, '').slice(0, 200), text: clean, dirty: true };
    view.draft = { title: view.title, artist: (title[1] || '').slice(0, 200), key: key, text: clean };
    if (/cifra|letra/i.test(view.draft.artist)) view.draft.artist = '';
    if (artist) view.draft.artist = artist.slice(0, 200);
    setStage(false);
    go(view);
    toast('Confira o título e toque em Salvar.');
  }

  /* ---------- PDF ---------- */
  var pdfLoading = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = function () { el.remove(); reject(new Error('falha ao carregar ' + src)); };
      document.head.appendChild(el);
    });
  }
  /** A biblioteca de PDF só é carregada quando alguém importa um arquivo. */
  function loadPdfLib() {
    if (!pdfLoading) {
      pdfLoading = loadScript('vendor/pdf.worker.min.js')
        .then(function () { return loadScript('vendor/pdf.min.js'); })
        .catch(function (e) { pdfLoading = null; throw e; });
    }
    return pdfLoading;
  }

  var pdfRequest = 0;
  function importPdfBytes(name, bytes) {
    var request = ++pdfRequest;
    sheet('<h2>Lendo o PDF…</h2><p>Posicionando os acordes sobre a letra.</p><button class="btn soft block" data-act="pdf-cancel">Cancelar</button>');
    var fail = function (message) {
      sheet('<h2>Não foi possível importar</h2><p>' + esc(message) + '</p><button class="btn block" data-act="close">Entendi</button>');
    };
    loadPdfLib()
      .then(function () { return PdfImport.read(window.pdfjsLib, bytes); })
      .then(function (pages) {
        if (request !== pdfRequest) return;
        var songs = PdfImport.convertSongs(pages, { width: +data.settings.pdfWidth, name: name });
        if (!songs.length) {
          fail('Este PDF não tem texto selecionável. Provavelmente é uma foto, digitalização ou partitura.');
          return;
        }
        var lines = songs.reduce(function (n, s) { return n + s.text.split('\n').length; }, 0);
        console.info('pdf-ok ' + lines);
        if (songs.length > 1) { offerCollection(songs); return; }
        var song = songs[0];
        var fallback = String(name || '').replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim();
        var chords = song.text.split('\n').some(Core.isChordLine);
        openImported(song.title || fallback, song.text, song.artist);
        if (!chords) toast('Nenhum acorde reconhecido. Revise a cifra antes de salvar.');
        else if (song.text.length > 60000) toast('O PDF é muito longo: apenas o começo foi importado.');
      })
      .catch(function (e) {
        if (request !== pdfRequest) return;
        console.error('pdf: ' + (e && e.message));
        fail(e && e.name === 'PasswordException' ? 'Este PDF é protegido por senha.' : 'O arquivo está danificado ou não é um PDF válido.');
      });
  }
  function offerCollection(songs, heading, note) {
    sheet('<h2>' + esc(heading || 'Coletânea com ' + songs.length + ' músicas') + '</h2><p>' +
      songs.slice(0, 5).map(function (s) { return esc(s.title); }).join('<br>') +
      (songs.length > 5 ? '<br>…' : '') + '</p>' + (note ? '<p>' + esc(note) + '</p>' : '') + '<button class="btn block" id="confirm">Importar todas</button>' +
      '<button class="btn soft block" data-act="close">Cancelar</button>');
    $('#confirm').onclick = function () {
      var added = 0;
      songs.forEach(function (s) {
        var song = cleanSong({ id: uid(), title: s.title, artist: s.artist, text: s.text, key: s.key || Core.detectKey(s.text) });
        var twice = data.songs.some(function (o) { return o.title === song.title && o.text === song.text; });
        if (!twice) { data.songs.push(song); added++; }
      });
      save();
      closeSheet();
      tab('library');
      toast(added + ' cifra(s) importada(s).');
    };
  }
  /** Chamado pelo Android: o arquivo é lido em pedaços para não estourar a memória. */
  function importPdf(name, size, chunks) {
    var bytes = new Uint8Array(size), at = 0;
    for (var n = 0; n < chunks; n++) {
      var binary = atob(native.pdfChunk(n));
      for (var i = 0; i < binary.length; i++) bytes[at++] = binary.charCodeAt(i);
    }
    native.pdfDone();
    if (at !== size) { toast('Não foi possível ler o arquivo. Tente novamente.'); return; }
    importPdfBytes(name, bytes);
  }
  function importLocalFile(file) {
    if (!file) return;
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
      file.arrayBuffer().then(function (buffer) { importPdfBytes(file.name, new Uint8Array(buffer)); });
    } else file.text().then(function (text) { importText(text, file.name); });
  }
  function chooseFile(accept) {
    var input = document.createElement('input');
    input.type = 'file';
    if (accept) input.accept = accept;
    input.multiple = !/pdf/.test(accept);
    input.onchange = function () {
      var files = Array.prototype.slice.call(input.files);
      if (files.length < 2) { importLocalFile(files[0]); return; }
      var texts = files.filter(function (f) { return !/\.pdf$/i.test(f.name); });
      Promise.all(texts.map(function (f) {
        return f.text().then(function (text) { return { name: f.name, text: text }; });
      })).then(function (list) { importTexts(list, files.length - texts.length); });
    };
    input.click();
  }

  /* ---------- Folhas (menus) ---------- */
  function sheet(html) {
    overlayEl.innerHTML = '<div class="sheet" role="dialog">' + html + '</div>';
    overlayEl.hidden = false;
  }
  function closeSheet() {
    if (voiceActive) { voiceActive = false; if (native) native.stopVoice(); }
    overlayEl.hidden = true;
    overlayEl.innerHTML = '';
  }
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }
  function askName(title, value, done) {
    sheet('<h2>' + esc(title) + '</h2><input class="input" id="name" maxlength="120" value="' + esc(value) + '" placeholder="Ex.: Culto de domingo">' +
      '<button class="btn block" id="confirm">Salvar</button><button class="btn soft block" data-act="close">Cancelar</button>');
    var input = $('#name');
    var ok = function () { var n = input.value.trim(); if (!n) return; closeSheet(); done(n); };
    $('#confirm').onclick = ok;
    input.onkeydown = function (e) { if (e.key === 'Enter') ok(); };
    input.focus();
  }
  function confirmSheet(title, message, label, done) {
    sheet('<h2>' + esc(title) + '</h2><p>' + esc(message) + '</p><button class="btn block" id="confirm">' + esc(label) + '</button>' +
      '<button class="btn soft block" data-act="close">Cancelar</button>');
    $('#confirm').onclick = function () { closeSheet(); done(); };
  }

  function songMenu() {
    var s = songContext().song;
    sheet('<h2>' + esc(s.title) + '</h2>' +
      '<div class="stepper"><span>Capotraste (casa)</span><button class="iconbtn" data-act="capo" data-i="-1">' + icon('minus') + '</button><b>' + s.capo +
      '</b><button class="iconbtn" data-act="capo" data-i="1">' + icon('plus') + '</button></div>' +
      '<div class="stepper"><span>Simplificar acordes</span><button class="btn ' + (s.simple ? '' : 'soft') + '" data-act="simple">' + (s.simple ? 'Ligado' : 'Desligado') + '</button></div>' +
      '<button class="btn block" data-act="stage">' + icon('full') + 'Modo palco</button>' +
      '<button class="btn soft block" data-act="add-to">' + icon('folder') + 'Adicionar a uma setlist</button>' +
      '<button class="btn soft block" data-act="share-song">' + icon('share') + 'Compartilhar cifra</button>' +
      '<button class="btn soft block" data-act="close">Fechar</button>');
  }

  /* ---------- Diagramas ---------- */
  var INSTRUMENTS = [['teclado', 'Teclado'], ['violao', 'Violão'], ['ukulele', 'Ukulele'], ['cavaco', 'Cavaco']];
  function chordSheet(chord) {
    var inst = data.settings.instrument;
    sheet('<h2>' + esc(chord) + '</h2><div class="tabs">' + INSTRUMENTS.map(function (i) {
      return '<button data-act="instrument" data-id="' + i[0] + '" data-chord="' + esc(chord) + '" class="' + (inst === i[0] ? 'on' : '') + '">' + i[1] + '</button>';
    }).join('') + '</div><div class="diagram">' + (inst === 'teclado' ? keyboardSvg(chord) : fretSvg(chord, inst)) +
      '</div><button class="btn soft block" data-act="close">Fechar</button>');
  }
  function keyboardSvg(chord) {
    var info = Core.chordNotes(chord);
    if (!info) return '<p>Diagrama indisponível.</p>';
    var names = Core.useFlats(chord.match(/^[A-G][#b]?m?(?!aj)/)[0]) || /^.b/.test(chord) ? Core.noteNames.flat : Core.noteNames.sharp;
    var marked = {};
    info.intervals.forEach(function (iv) { marked[info.root + (iv % 12)] = true; });
    if (info.bass !== null) marked[info.bass < info.root ? info.bass : info.bass - 12] = true;
    var low = Math.min.apply(null, Object.keys(marked).map(Number));
    var offset = low < 0 ? 12 : 0;
    var white = [0, 2, 4, 5, 7, 9, 11], w = 22, svg = '', blacks = '', x = 0;
    var octaves = 2 + (offset ? 1 : 0);
    for (var n = 0; n < octaves * 12; n++) {
      var on = marked[n - offset];
      if (white.indexOf(n % 12) >= 0) {
        svg += '<rect x="' + x * w + '" y="0" width="' + w + '" height="100" rx="3" style="fill:' + (on ? 'var(--primary)' : '#fff') + '" stroke="#b0a096"/>';
        x++;
      } else {
        blacks += '<rect x="' + (x * w - 7) + '" y="0" width="14" height="62" rx="2" fill="' + (on ? '#e0ac45' : '#2a1219') + '" stroke="#2a1219"/>';
      }
    }
    var list = info.notes.map(function (p) { return names[p]; });
    if (info.bass !== null) list.unshift('baixo ' + names[info.bass]);
    return '<div><svg viewBox="-1 -1 ' + (x * w + 2) + ' 102" width="' + x * w + '">' + svg + blacks + '</svg><p style="text-align:center;margin-top:10px">' + list.join(' · ') + '</p></div>';
  }
  function fretSvg(chord, inst) {
    var shape = Core.fretShape(chord, inst);
    if (!shape) return '<p>Não há posição simples para este acorde neste instrumento.</p>';
    var fretted = shape.filter(function (f) { return f > 0; });
    var max = Math.max.apply(null, fretted.concat(0)), start = max > 4 ? Math.min.apply(null, fretted) : 1;
    var n = shape.length, gx = 30, gy = 34, sw = 28, fh = 34, frets = 4, svg = '', i;
    var ink = 'currentColor';
    for (i = 0; i < n; i++) svg += '<line x1="' + (gx + i * sw) + '" y1="' + gy + '" x2="' + (gx + i * sw) + '" y2="' + (gy + frets * fh) + '" stroke="' + ink + '" stroke-width="1" opacity=".6"/>';
    for (i = 0; i <= frets; i++) svg += '<line x1="' + gx + '" y1="' + (gy + i * fh) + '" x2="' + (gx + (n - 1) * sw) + '" y2="' + (gy + i * fh) + '" stroke="' + ink + '" stroke-width="' + (i === 0 && start === 1 ? 5 : 1) + '" opacity=".6"/>';
    if (start > 1) svg += '<text x="' + (gx - 10) + '" y="' + (gy + fh / 2 + 4) + '" text-anchor="end" font-size="12" fill="' + ink + '">' + start + 'ª</text>';
    shape.forEach(function (f, s) {
      var x = gx + s * sw;
      if (f < 1) svg += '<text x="' + x + '" y="' + (gy - 10) + '" text-anchor="middle" font-size="14" fill="' + ink + '">' + (f < 0 ? '×' : '○') + '</text>';
      else svg += '<circle cx="' + x + '" cy="' + (gy + (f - start + 0.5) * fh) + '" r="10" style="fill:var(--primary)"/>';
    });
    var width = gx * 2 + (n - 1) * sw;
    return '<svg viewBox="0 0 ' + width + ' ' + (gy + frets * fh + 10) + '" width="' + width * 1.1 + '">' + svg + '</svg>';
  }

  /* ---------- Voz ---------- */
  var voiceActive = false;
  function voice() {
    overlayEl.innerHTML = '<div class="voice" role="dialog"><div class="ask">Como posso ajudar? <button class="help" data-act="voice-help" aria-label="Ajuda">?</button></div>' +
      '<button class="orb" data-act="voice" aria-label="Falar">' + icon('mic') + '</button><div class="status" id="vstatus">Preparando…</div>' +
      '<div class="examples" id="vhelp" hidden>“Tocar Amazing Grace”<br>“Abrir setlists”<br>“Mostrar favoritas”<br>“Nova cifra”</div>' +
      '<button class="close" data-act="close">Cancelar</button></div>';
    overlayEl.hidden = false;
    voiceActive = true;
    if (native) native.startVoice();
    else onVoice('error', 'A busca por voz funciona no aplicativo Android.');
  }
  function onVoice(type, value) {
    if (!voiceActive) return;
    var box = overlayEl.querySelector('.voice'), status = $('#vstatus');
    if (!box) return;
    box.classList.toggle('listening', type === 'ready' || type === 'partial');
    if (type === 'ready') status.textContent = 'Ouvindo…';
    else if (type === 'partial') status.textContent = value;
    else if (type === 'error') status.textContent = value;
    else if (type === 'result') {
      closeSheet();
      var cmd = Core.voiceCommand(value);
      if (cmd.action === 'setlists' || cmd.action === 'favorites') tab(cmd.action);
      else if (cmd.action === 'new') { setStage(false); go({ name: 'edit' }); }
      else {
        tab('search');
        current().query = cmd.query;
        var found = Core.searchSongs(data.songs, cmd.query);
        if (found.length === 1) go({ name: 'song', id: found[0].id });
        else render();
      }
    }
  }


  /* ---------- Biblioteca do site (louvorescifrados.com.br) ---------- */
  var API = window.ADORE_API || 'https://www.louvorescifrados.com.br/api/adore';
  var CAT_KEY = 'adorechords.catalogo';
  var httpWait = {};
  /** GET com resposta em texto. No Android passa pela ponte nativa (a página local não tem CORS). */
  function httpGet(url, cb) {
    if (native && typeof native.httpGet === 'function') {
      var id = uid();
      httpWait[id] = cb;
      native.httpGet(url, id);
      return;
    }
    fetch(url, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.text();
    }).then(function (t) { cb(null, t); }, function (e) { cb(e || new Error('rede')); });
  }
  function onHttp(id, ok, text) {
    var cb = httpWait[id];
    delete httpWait[id];
    if (cb) cb(ok ? null : new Error(String(text || 'rede')), ok ? text : '');
  }
  function getJson(url, cb) {
    httpGet(url, function (err, text) {
      if (err) return cb(err);
      try { cb(null, JSON.parse(text)); } catch (e) { cb(new Error('resposta inválida')); }
    });
  }
  var catalog = null;
  function loadCatalog() {
    if (catalog) return catalog;
    try { catalog = JSON.parse(localStorage.getItem(CAT_KEY) || 'null'); } catch (e) { catalog = null; }
    return catalog;
  }
  function siteSongId(path) {
    var h = 5381, i;
    for (i = 0; i < path.length; i++) h = ((h * 33) ^ path.charCodeAt(i)) >>> 0;
    return 'site-' + h.toString(36) + '-' + path.length.toString(36);
  }
  function fixed(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function siteSearch(q, limit) {
    var c = loadCatalog();
    if (!c) return [];
    var words = fixed(q).split(/\s+/).filter(Boolean), out = [], i, it, hay, ok, w;
    for (i = 0; i < c.itens.length && out.length < limit; i++) {
      it = c.itens[i];
      hay = fixed(it[1] + ' ' + it[2]);
      ok = true;
      for (w = 0; w < words.length; w++) if (hay.indexOf(words[w]) < 0) { ok = false; break; }
      if (ok) out.push(it);
    }
    return out;
  }
  function siteHave(it) { return !!songById(siteSongId(it[4])); }

  VIEWS.site = function (v) {
    var c = loadCatalog();
    screenEl.innerHTML = '<div class="scroll"><div class="page"><div class="head"><button class="iconbtn" data-act="back" aria-label="Voltar">' + icon('back') + '</button><h1>Biblioteca do site</h1></div>' +
      '<div class="searchrow"><div class="searchbox">' + icon('search') +
      '<input id="sq" type="search" autocomplete="off" placeholder="Música ou artista" value="' + esc(v.query || '') + '"></div></div>' +
      '<p class="hint" id="sinfo"></p><div id="slist"></div>' +
      '<div class="card"><button class="btn soft block" data-act="site-refresh">' + (c ? 'Atualizar lista do site' : 'Baixar a lista do site') + '</button></div></div></div>';
    $('#sq').addEventListener('input', function () { v.query = this.value; siteList(v); });
    siteList(v);
    if (!c && !v.loading) siteRefresh(v);
  };
  function siteList(v) {
    var c = loadCatalog(), box = $('#slist'), info = $('#sinfo');
    if (!box) return;
    if (!c) { info.textContent = v.loading ? 'Baixando a lista de cifras do site…' : (v.error || 'A lista do site ainda não foi baixada.'); box.innerHTML = ''; return; }
    var q = (v.query || '').trim();
    var found = siteSearch(q, q ? 60 : 30);
    v.found = found;
    info.textContent = c.itens.length + ' cifras no site' + (c.em ? ' · lista de ' + c.em : '') + (q ? '' : ' · digite para buscar');
    box.innerHTML = '<div class="list">' + found.map(function (it, i) {
      var have = siteHave(it);
      return '<div class="item"><button class="main" data-act="' + (have ? 'open' : 'site-get') + '" data-id="' + (have ? siteSongId(it[4]) : i) + '"><strong>' + esc(it[1]) +
        '</strong><small>' + esc(it[2] || 'Artista não informado') + (it[3] ? ' · ' + esc(it[3]) : '') + '</small></button>' +
        '<span class="badge">' + (have ? '✓ salva' : 'Baixar') + '</span></div>';
    }).join('') + '</div>' + (q && found.length ? '<button class="btn block" data-act="site-all">Baixar estas ' + found.length + ' cifras</button>' : '') +
      (q && !found.length ? '<p class="hint">Nada encontrado no site.</p>' : '');
  }
  function siteRefresh(v) {
    v = v || current();
    v.loading = true; v.error = '';
    siteList(v);
    getJson(API + '/catalogo', function (err, d) {
      v.loading = false;
      if (err || !d || !Array.isArray(d.itens)) {
        v.error = 'Não consegui acessar o site agora. Confira a internet e tente de novo.';
        if (current() === v && $('#sinfo')) siteList(v);
        return;
      }
      catalog = {
        versao: d.versao || '', em: new Date().toLocaleDateString('pt-BR'),
        itens: d.itens.filter(function (x) { return x && x.caminho && x.titulo; }).map(function (x) {
          return [String(x.id || x.caminho), String(x.titulo), String(x.artista || ''), String(x.tom || ''), String(x.caminho)];
        })
      };
      try { localStorage.setItem(CAT_KEY, JSON.stringify(catalog)); } catch (e) { toast('Sem espaço para guardar a lista do site.'); }
      if (current() === v) render();
    });
  }
  /** Guarda a cifra recebida do site como música normal do app. */
  function siteStore(it, d) {
    if (!d || typeof d.texto !== 'string' || !d.texto.trim()) return false;
    var song = cleanSong({
      id: siteSongId(it[4]), title: d.titulo || it[1], artist: d.artista || it[2], key: d.tom || it[3],
      text: Core.normalizeText(d.texto)
    });
    if (!song) return false;
    var old = songById(song.id);
    if (old) { old.title = song.title; old.artist = song.artist; old.key = song.key || old.key; old.text = song.text; }
    else data.songs.push(song);
    return true;
  }
  /** Baixa uma cifra. cb(erro) */
  function siteFetch(it, cb) {
    getJson(API + '/cifra?path=' + encodeURIComponent(it[4]), function (err, d) {
      cb(err || (siteStore(it, d) ? null : new Error('vazia')));
    });
  }
  function siteGetMany(items) {
    var todo = items.filter(function (it) { return !siteHave(it); }), total = todo.length, done = 0, fail = 0, next = 0, cancelled = false;
    if (!total) { toast('Estas cifras já estão salvas.'); return; }
    function paint() {
      var el = $('#sprog');
      if (el) el.textContent = (done + fail) + ' de ' + total + (fail ? ' · ' + fail + ' falharam' : '');
    }
    sheet('<h2>Baixando cifras</h2><p id="sprog"></p><button class="btn soft block" id="scancel">Parar</button>');
    $('#scancel').onclick = function () { cancelled = true; finish(); };
    function finish() {
      save();
      closeSheet();
      if (current().name === 'site') render();
      toast(done + (done === 1 ? ' cifra salva' : ' cifras salvas') + (fail ? ' · ' + fail + ' falharam' : '') + '. Já funcionam sem internet.');
    }
    var BATCH = 40, pos = 0, running = 0;
    function pump() {
      if (cancelled) return;
      if (pos >= total) { if (!running) finish(); return; }
      var part = todo.slice(pos, pos + BATCH), byPath = {};
      pos += BATCH; running++;
      part.forEach(function (it) { byPath[it[4]] = it; });
      getJson(API + '/lote?ids=' + part.map(function (it) { return encodeURIComponent(it[4]); }).join(','), function (err, d) {
        running--;
        var got = 0;
        if (!err && d && Array.isArray(d.itens)) {
          d.itens.forEach(function (x) {
            var it = x && byPath[x.id];
            if (it && siteStore(it, x)) { got++; delete byPath[x.id]; }
          });
        }
        done += got; fail += part.length - got;
        paint(); save();
        if (!cancelled) pump();
      });
    }
    paint();
    pump(); pump();
  }

  /* ---------- Ações ---------- */
  var ACTIONS = {
    site: function () { go({ name: 'site', query: '' }); },
    'site-refresh': function () { siteRefresh(); },
    'site-get': function (el) {
      var v = current(), it = v.found && v.found[+el.dataset.id];
      if (!it) return;
      toast('Baixando…');
      siteFetch(it, function (err) {
        if (err) { toast('Não consegui baixar esta cifra. Tente de novo.'); return; }
        save(); toast('Salva. Funciona sem internet.');
        if (current() === v) { if (v.name === 'search') results(v); else siteList(v); }
      });
    },
    'site-all': function () {
      var v = current();
      if (!v.found || !v.found.length) return;
      confirmSheet('Baixar cifras?', 'Serão baixadas até ' + v.found.length + ' cifras para usar sem internet.', 'Baixar', function () { siteGetMany(v.found); });
    },
    tab: function (el) { closeSheet(); tab(el.dataset.id); },
    back: function () { back(); },
    close: closeSheet,
    open: function (el) { closeSheet(); go({ name: 'song', id: el.dataset.id }); },
    'new': function () { var v = current(); go({ name: 'edit', title: v.name === 'search' ? v.query.trim() : '' }); },
    web: function () { webSearch(current().query || ''); },
    voice: voice,
    'voice-help': function () { $('#vhelp').hidden = !$('#vhelp').hidden; },
    'set-new': function () {
      askName('Nova setlist', '', function (name) {
        var l = { id: uid(), name: name, songs: [] };
        data.setlists.push(l); save(); go({ name: 'setlist', id: l.id });
      });
    },
    'set-open': function (el) { go({ name: 'setlist', id: el.dataset.id }); },
    'set-play': function (el) { go({ name: 'song', setId: current().id, index: +el.dataset.i }); },
    'set-up': function (el) { moveSong(+el.dataset.i, -1); },
    'set-down': function (el) { moveSong(+el.dataset.i, 1); },
    'set-remove': function (el) { setById(current().id).songs.splice(+el.dataset.i, 1); save(); redraw(); },
    'set-add': function () {
      var l = setById(current().id);
      var songs = data.songs.slice().sort(byTitle);
      sheet('<h2>Adicionar músicas</h2>' + (songs.length ? '<div class="list">' + songs.map(function (s) {
        var inSet = l.songs.indexOf(s.id) >= 0;
        return '<div class="item"><button class="main" data-act="set-toggle" data-id="' + s.id + '"><strong>' + esc(s.title) + '</strong><small>' + esc(s.artist) +
          '</small></button><span class="badge"' + (inSet ? '' : ' hidden') + '>✓</span></div>';
      }).join('') + '</div>' : '<p>Salve algumas cifras primeiro.</p>') + '<button class="btn block" data-act="close">Concluir</button>');
    },
    'set-toggle': function (el) {
      var l = setById(current().id), id = el.dataset.id, i = l.songs.indexOf(id);
      if (i >= 0) l.songs.splice(i, 1); else l.songs.push(id);
      el.parentNode.querySelector('.badge').hidden = i >= 0;
      save(); redraw();
    },
    'set-menu': function () {
      sheet('<h2>Setlist</h2><button class="btn block" data-act="set-share">' + icon('share') + 'Compartilhar com a banda</button>' +
        '<button class="btn soft block" data-act="set-rename">Renomear</button><button class="btn danger block" data-act="set-delete">Excluir setlist</button>' +
        '<button class="btn soft block" data-act="close">Fechar</button>');
    },
    'set-share': function () {
      var l = setById(current().id);
      closeSheet();
      shareData(l.name, l.songs.map(songById).filter(Boolean), [l]);
    },
    'set-rename': function () {
      var l = setById(current().id);
      askName('Renomear setlist', l.name, function (name) { l.name = name; save(); redraw(); });
    },
    'set-delete': function () {
      var l = setById(current().id);
      confirmSheet('Excluir setlist?', '"' + l.name + '" será excluída. As cifras continuam salvas.', 'Excluir', function () {
        data.setlists.splice(data.setlists.indexOf(l), 1); save(); pop();
      });
    },
    tr: function (el) { var s = songContext().song; s.tr = (s.tr + +el.dataset.i) % 12; save(); redraw(); },
    'tr-reset': function () { songContext().song.tr = 0; save(); redraw(); },
    font: function (el) {
      var s = songContext().song;
      s.font = Math.min(30, Math.max(10, (s.font || data.settings.font) + +el.dataset.i)); save(); redraw();
    },
    scroll: toggleScroll,
    speed: function (el) {
      var s = songContext().song;
      s.speed = Math.min(400, Math.max(10, Math.round(s.speed * 10) * 10 + 10 * +el.dataset.i)) / 100;
      $('#speedval').textContent = speedLabel(s); save();
    },
    dark: function () { data.settings.dark = !data.settings.dark; save(); redraw(); },
    fav: function () { var s = songContext().song; s.fav = !s.fav; save(); redraw(); },
    edit: function (el) { go({ name: 'edit', id: el.dataset.id }); },
    step: function (el) { stepSong(+el.dataset.i); },
    chord: function (el) { chordSheet(el.dataset.id); },
    instrument: function (el) { data.settings.instrument = el.dataset.id; save(); chordSheet(el.dataset.chord); },
    'song-menu': songMenu,
    capo: function (el) {
      var s = songContext().song;
      s.capo = Math.min(11, Math.max(0, s.capo + +el.dataset.i)); save(); redraw(); songMenu();
    },
    'simple-bar': function () { var s = songContext().song; s.simple = !s.simple; save(); redraw(); },
    theme: function (el) {
      var id = el.dataset.id, t = THEMES.filter(function (x) { return x[0] === id; })[0];
      if (t) { data.settings.themeMain = t[2]; data.settings.themeAccent = t[3]; }
      data.settings.theme = id; save(); applyTheme(); render();
    },
    simple: function () { var s = songContext().song; s.simple = !s.simple; save(); redraw(); songMenu(); },
    stage: function () { closeSheet(); setStage(!document.body.classList.contains('stage')); redraw(); },
    'add-to': function () {
      var s = songContext().song;
      sheet('<h2>Adicionar a uma setlist</h2>' + (data.setlists.length ? '<div class="list">' + data.setlists.map(function (l) {
        return '<div class="item"><button class="main" data-act="add-here" data-id="' + l.id + '"><strong>' + esc(l.name) + '</strong></button>' +
          (l.songs.indexOf(s.id) >= 0 ? '<span class="badge">✓</span>' : '') + '</div>';
      }).join('') + '</div>' : '<p>Crie uma setlist na aba Setlist.</p>') + '<button class="btn soft block" data-act="close">Fechar</button>');
    },
    'add-here': function (el) {
      var l = setById(el.dataset.id), s = songContext().song;
      if (l.songs.indexOf(s.id) < 0) { l.songs.push(s.id); save(); }
      closeSheet(); toast('Adicionada a ' + l.name + '.');
    },
    'share-song': function () { var s = songContext().song; closeSheet(); shareData(s.title, [s], []); },
    'save-song': saveSong,
    'delete-song': function () {
      var v = current(), s = songById(v.id);
      confirmSheet('Excluir cifra?', '"' + s.title + '" será apagada deste aparelho e das setlists.', 'Excluir', function () {
        data.songs.splice(data.songs.indexOf(s), 1);
        data.setlists.forEach(function (l) { l.songs = l.songs.filter(function (id) { return id !== s.id; }); });
        save();
        stack = [{ name: 'library' }];
        render();
      });
    },
    paste: function () {
      var put = function (text) {
        if (!text) { toast('A área de transferência está vazia.'); return; }
        var v = current(), area = $('#f-text');
        area.value = (area.value ? area.value + '\n\n' : '') + Core.normalizeText(text);
        v.draft.text = area.value; v.dirty = true;
      };
      if (native) put(native.clipboard());
      else if (navigator.clipboard) navigator.clipboard.readText().then(put, function () { toast('Toque e segure no campo para colar.'); });
    },
    'export': function () {
      var content = exportPayload(data.songs, data.setlists);
      if (native) native.exportFile(fileName('louvores-cifrados-backup'), content);
      else download(fileName('louvores-cifrados-backup'), content);
    },
    'import': function () { if (native) native.pickFile('*/*'); else chooseFile(''); },
    pdf: function () { if (native) native.pickFile('application/pdf'); else chooseFile('.pdf,application/pdf'); },
    'pdf-cancel': function () { pdfRequest++; closeSheet(); }
  };

  function moveSong(i, delta) {
    var songs = setById(current().id).songs, j = i + delta;
    if (j < 0 || j >= songs.length) return;
    var t = songs[i]; songs[i] = songs[j]; songs[j] = t;
    save(); redraw();
  }

  /** Botão voltar do Android. Retorna false quando o app pode ser fechado. */
  function back() {
    if (!overlayEl.hidden) { closeSheet(); return true; }
    if (document.body.classList.contains('stage')) { setStage(false); redraw(); return true; }
    var v = current();
    if (v.name === 'edit' && v.dirty) {
      confirmSheet('Descartar alterações?', 'O que você digitou não foi salvo.', 'Descartar', pop);
      return true;
    }
    if (stack.length > 1) { pop(); return true; }
    if (v.name === 'search' && v.query) { v.query = ''; render(); return true; }
    if (v.name !== 'search') { tab('search'); return true; }
    return false;
  }

  /** Teclas de pedal Bluetooth / teclado. */
  function pedal(key) {
    var el = $('#songscroll');
    if (!el || !overlayEl.hidden) return;
    var page = el.clientHeight * 0.7;
    if (/Arrow(Up|Down)|Page/.test(key)) holdUntil = performance.now() + 700; // deixa a rolagem do pedal terminar
    if (key === 'ArrowDown' || key === 'PageDown') {
      if (el.scrollTop >= el.scrollHeight - el.clientHeight - 2) stepSong(1);
      else el.scrollBy({ top: page, behavior: 'smooth' });
    } else if (key === 'ArrowUp' || key === 'PageUp') {
      if (el.scrollTop <= 2) stepSong(-1);
      else el.scrollBy({ top: -page, behavior: 'smooth' });
    } else if (key === 'ArrowRight') stepSong(1);
    else if (key === 'ArrowLeft') stepSong(-1);
    else if (key === ' ' || key === 'Enter') toggleScroll();
  }

  document.addEventListener('click', function (e) {
    if (e.target === overlayEl) { closeSheet(); return; }
    var el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el);
  });
  document.addEventListener('keydown', function (e) {
    if (current().name !== 'song' || !overlayEl.hidden) return;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|PageUp|PageDown| |Enter)$/.test(e.key)) { e.preventDefault(); pedal(e.key); }
  });
  var resizeTimer, lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth === lastWidth) return; // teclado abrindo não redesenha
      lastWidth = window.innerWidth;
      if (current().name === 'song') redraw();
    }, 150);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { flush(); stopScroll(); } });
  window.addEventListener('pagehide', flush);

  // Funções chamadas pelo Android
  window.App = {
    back: back,
    pedal: pedal,
    voice: onVoice,
    importText: importText,
    importTexts: importTexts,
    importPdf: importPdf,
    importSong: openImported,
    http: onHttp,
    flush: flush,
    keyboard: function (open) { document.body.classList.toggle('typing', !!open); },
    toast: toast
  };

  render();
  if (native) native.ready();
})();
