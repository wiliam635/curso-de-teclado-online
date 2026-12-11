/* Louvores Cifrados — lógica musical pura (sem DOM). Usada pelo app e pelos testes. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Core = factory();
})(this, function () {
  'use strict';

  var SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var NATURAL = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  var CHORD_RE = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|M|m|º|°|ø|\+|-)?\d{0,2}(?:M|\+|-)?(?:(?:maj|min|dim|aug|sus|add|no|omit|[#b+\-])\d{0,2}[+\-M]?|\([^()\s]*\))*(?:\/(?:[A-G][#b]?|[#b]?\d{1,2}[+\-#bM]?)(?:\([^()\s]*\))?)*$/;

  // Símbolos que podem aparecer numa linha de acordes sem serem acordes
  var FILLER_RE = /^(?:\||\|\||\/|\/\/|%|-+|–|\.+|\*+|:\||\|:|\(?\d+\s?[xX]\)?|\(?[xX]\d+\)?|N\.?C\.?|\(?bis\)?)$/i;
  var LABEL_RE = /^(\s*(?:intro(?:dução)?|solo|final|ponte|riff|passagem|interlúdio|instrumental|tag|coda|base)\s*\d*\s*:)(.*)$/i;
  var SECTION_WORDS = /^(?:(?:refrão|refrao) final|pós[- ]?refrão|ministração|intro(?:dução)?|verso|estrofe|pré[- ]?refrão|pre[- ]?refrao|refrão|refrao|coro|ponte|solo|final|interlúdio|instrumental|tag|coda|passagem|bridge|chorus|verse|pre[- ]?chorus|outro|primeira parte|segunda parte|terceira parte)(?:\s*\d+)?(?:\s*\(?\d?\s?[xX]\d?\)?)?$/i;

  function isChord(token) {
    return CHORD_RE.test(token);
  }

  function noteIndex(name) {
    var i = NATURAL[name.charAt(0)];
    if (name.charAt(1) === '#') i += 1;
    if (name.charAt(1) === 'b') i -= 1;
    return (i + 12) % 12;
  }

  function useFlats(key) {
    return /^(?:F|Bb|Eb|Ab|Db|Dm|Gm|Cm|Fm|Bbm|Ebm)$/.test(key || '');
  }

  function shiftNote(name, steps, flats) {
    return (flats ? FLAT : SHARP)[(noteIndex(name) + steps + 120) % 12];
  }

  function transposeChord(chord, steps, flats) {
    if (!steps) return chord;
    // troca a tônica e cada baixo escrito como nota (depois de "/")
    return chord.replace(/(^|\/)([A-G][#b]?)/g, function (_, sep, note) {
      return sep + shiftNote(note, steps, flats);
    });
  }

  function transposeKey(key, steps) {
    var m = /^([A-G][#b]?)(m?)$/.exec(key || '');
    if (!m || !(steps % 12)) return key || '';
    var asFlat = shiftNote(m[1], steps, true) + m[2];
    if (useFlats(asFlat)) return asFlat;
    return shiftNote(m[1], steps, false) + m[2];
  }

  /** Reduz o acorde à tríade (maior, menor, diminuta ou aumentada). */
  function simplifyChord(chord) {
    var m = /^([A-G][#b]?)(.*)$/.exec(chord);
    if (!m) return chord;
    var rest = m[2];
    var q = '';
    if (/^(?:dim|º|°)/.test(rest)) q = 'dim';
    else if (/^(?:m(?!aj)|min|ø|-(?!\d))/.test(rest)) q = 'm';
    else if (/^(?:aug|\+)/.test(rest)) q = 'aug';
    if (q === 'm' && /(?:b5|5-|5b)/.test(rest)) q = 'dim';
    return m[1] + q;
  }

  /** Separa um token do tipo "(Am7" ou "G)" em prefixo, núcleo e sufixo. */
  function splitToken(token) {
    var pre = '', post = '', core = token;
    while (/^[(\[|]/.test(core)) { pre += core.charAt(0); core = core.slice(1); }
    while (/[\])|,;]$/.test(core)) {
      var last = core.charAt(core.length - 1);
      if (last === ')' && (core.split('(').length >= core.split(')').length)) break;
      post = last + post;
      core = core.slice(0, -1);
    }
    return { pre: pre, core: core, post: post };
  }

  function isChordLine(line) {
    var label = LABEL_RE.exec(line);
    var body = label ? label[2] : line;
    var tokens = body.trim().split(/\s+/).filter(Boolean);
    var chords = 0;
    for (var i = 0; i < tokens.length; i++) {
      if (FILLER_RE.test(tokens[i])) continue;
      var core = splitToken(tokens[i]).core;
      if (core === '' || FILLER_RE.test(core)) continue;
      if (!isChord(core)) return false;
      chords++;
    }
    return chords > 0;
  }

  function sectionName(line) {
    var t = line.trim();
    var bracket = /^\[([^\[\]]{1,40})\]$/.exec(t);
    if (bracket) {
      var inner = bracket[1].trim();
      return isChord(inner) ? null : inner;
    }
    var bare = t.replace(/:$/, '').replace(/\s+\d\/\d$/, '').trim();
    if (bare && SECTION_WORDS.test(bare)) return t.replace(/:$/, '').trim();
    return null;
  }

  /** Mapeia cada token de acorde de uma linha, preservando colunas. */
  function mapChords(line, fn) {
    var label = LABEL_RE.exec(line);
    var prefix = label ? label[1] : '';
    var body = label ? label[2] : line;
    var out = prefix;
    var re = /\S+/g, m;
    while ((m = re.exec(body))) {
      var column = prefix.length + m.index;
      var parts = splitToken(m[0]);
      var text = isChord(parts.core) ? parts.pre + fn(parts.core) + parts.post : m[0];
      if (out.length < column) out += new Array(column - out.length + 1).join(' ');
      else if (out.length > prefix.length) out += ' ';
      out += text;
    }
    return out;
  }

  function chordProToPlain(line) {
    var chords = '', lyric = '';
    var re = /\[([^\[\]]*)\]/g, last = 0, m;
    while ((m = re.exec(line))) {
      lyric += line.slice(last, m.index);
      if (chords.length > lyric.length - 1 && chords.length) {
        // evita acordes sobrepostos: abre espaço na letra
        while (lyric.length < chords.length + 1) lyric += ' ';
      }
      while (chords.length < lyric.length) chords += ' ';
      chords += m[1];
      last = re.lastIndex;
    }
    lyric += line.slice(last);
    return [chords.replace(/\s+$/, ''), lyric.replace(/\s+$/, '')];
  }

  function hasInlineChords(line) {
    var found = line.match(/\[[^\[\]]*\]/g);
    if (!found || sectionName(line)) return false;
    return found.every(function (f) { return isChord(f.slice(1, -1)); });
  }

  function squashName(s) {
    return String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  var NUMBER_PREFIX = /^\s*\d{1,3}\s*[-–—.)_]\s*/;
  /** Monta uma cifra a partir de um arquivo de texto: título, artista, tom e corpo. */
  function textSong(name, text) {
    var base = String(name || '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/_+/g, ' ')
      .replace(/\s*[-–—]\s*linhas curtas\s*$/i, '').replace(NUMBER_PREFIX, '').trim();
    var lines = normalizeText(String(text || '').replace(/^﻿/, '')).replace(/^\n+/, '').split('\n');
    var title = base;
    // a primeira linha é o título quando está isolada e combina com o nome do arquivo
    var first = (lines[0] || '').trim();
    var heading = first.replace(NUMBER_PREFIX, '');
    var a = squashName(heading).slice(0, 10), b = squashName(base).slice(0, 10);
    if (a.length >= 3 && !(lines[1] || '').trim() && first.length <= 120 && !isChordLine(first) &&
        sectionName(first) === null && (!b || a.indexOf(b) === 0 || b.indexOf(a) === 0)) {
      title = heading;
      lines.shift();
    }
    var key = '';
    var body = lines.join('\n').replace(/^\n+/, '')
      .replace(/^[ \t]*tom[ \t]*:[ \t]*([A-G][#b]?m?)[ \t]*(?:\n+|$)/im, function (_, k) { key = k; return ''; });
    var parts = title.split(/\s+[-–—|]\s+/);
    return {
      title: (parts.shift() || '').trim(), artist: parts.join(' - ').trim(), key: key, text: body
    };
  }

  /**
   * Texto copiado da página inteira do site Louvores Cifrados: tira o cabeçalho
   * (título, artista, tom, botões) e o rodapé (acordes, aulas, links).
   * Devolve null quando o texto não parece vir de lá.
   */
  function siteText(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var footer = /^\s*(ACORDES NO (TECLADO|VIOL[ÃA]O)|ENVIAR CORRE[ÇC][ÃA]O|Enviar corre[çc][ãa]o desta cifra|VIDEOAULAS)\s*$/;
    var head = -1, i;
    for (i = 0; i < lines.length && i < 12; i++) if (/^\s*CIFRA PARA\b/i.test(lines[i])) { head = i; break; }
    var end = lines.length;
    for (i = Math.max(head, 0); i < lines.length; i++) if (footer.test(lines[i])) { end = i; break; }
    if (head < 0 && end === lines.length) return null;
    var title = '', artist = '', key = '', start = 0;
    if (head >= 0) {
      var meta = [];
      for (i = head + 1; i < Math.min(lines.length, head + 40); i++) {
        var t = lines[i].trim();
        if (/^Original$/i.test(t)) { start = i + 1; break; }
        var k = /^Tom:\s*([A-G][#b]?m?)\s*$/i.exec(t);
        if (k) key = k[1];
        else if (t && !/^(Ano:|N[ií]vel:|TOM ATUAL$|½ tom$|[♯♭] |Simplificar|Acordes completos)/i.test(t) && !/^[A-G][#b]?m?$/.test(t)) meta.push(t);
      }
      title = meta[0] || '';
      artist = meta[1] || '';
    }
    var body = lines.slice(start, end).join('\n').replace(/^\s*\n/, '');
    return { title: title, artist: artist, key: key, text: body };
  }

  /** Normaliza texto colado/importado: tabs, ChordPro, linhas em excesso. */
  function normalizeText(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').replace(/ /g, ' ').split('\n');
    var out = [];
    lines.forEach(function (raw) {
      var line = raw.replace(/\t/g, '    ').replace(/\s+$/, '');
      var directive = /^\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}$/i.exec(line.trim());
      if (directive) {
        var d = directive[1].toLowerCase();
        if (d === 'comment' || d === 'c') out.push('[' + (directive[2] || '') + ']');
        else if (d === 'soc' || d === 'start_of_chorus') out.push('[Refrão]');
        else if (d === 'sov' || d === 'start_of_verse') out.push('[Verso]');
        return;
      }
      if (hasInlineChords(line)) {
        var pair = chordProToPlain(line);
        out.push(pair[0]);
        if (pair[1].trim()) out.push(pair[1]);
        return;
      }
      if (line === '' && (out.length === 0 || out[out.length - 1] === '')) return;
      out.push(line);
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    return out.join('\n');
  }

  /** Converte o texto da cifra em blocos para exibição. */
  function parse(text) {
    var lines = normalizeText(text).split('\n');
    var blocks = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!line.trim()) { blocks.push({ type: 'blank' }); continue; }
      var section = sectionName(line);
      if (section !== null) { blocks.push({ type: 'section', text: section }); continue; }
      // "[Intro] C G Am F"
      var head = /^\s*\[([^\[\]]{1,40})\]\s*(\S.*)$/.exec(line);
      if (head && !isChord(head[1]) && isChordLine(head[2])) {
        blocks.push({ type: 'section', text: head[1] });
        line = head[2];
      }
      if (isChordLine(line)) {
        var next = lines[i + 1];
        if (next !== undefined && next.trim() && !isChordLine(next) && sectionName(next) === null && !/^\s*\[/.test(next)) {
          blocks.push({ type: 'pair', chords: line, lyric: next });
          i++;
        } else {
          blocks.push({ type: 'chords', chords: line });
        }
        continue;
      }
      blocks.push({ type: 'lyric', lyric: line });
    }
    return blocks;
  }

  /**
   * Quebra um par acordes/letra em larguras de até `cols` colunas,
   * mantendo cada acorde sobre a mesma sílaba e sem cortar palavras.
   */
  function wrapPair(chords, lyric, cols) {
    chords = chords || '';
    lyric = lyric || '';
    var rows = [];
    cols = Math.max(8, cols | 0);
    while (Math.max(chords.length, lyric.length) > cols) {
      var cut = -1;
      for (var i = cols; i > Math.floor(cols / 3); i--) {
        var inChord = i < chords.length && chords.charAt(i) !== ' ' && chords.charAt(i - 1) !== ' ';
        var inWord = i < lyric.length && lyric.charAt(i) !== ' ' && lyric.charAt(i - 1) !== ' ';
        if (!inChord && !inWord) { cut = i; break; }
      }
      if (cut < 0) {
        cut = cols;
        while (cut > 1 && cut < chords.length && chords.charAt(cut) !== ' ' && chords.charAt(cut - 1) !== ' ') cut--;
        if (cut <= 1) cut = cols;
      }
      rows.push([chords.slice(0, cut).replace(/\s+$/, ''), lyric.slice(0, cut).replace(/\s+$/, '')]);
      var restC = chords.slice(cut), restL = lyric.slice(cut);
      // remove o recuo comum das duas linhas
      var lead = Math.min(
        restC.trim() ? restC.length - restC.replace(/^\s+/, '').length : Infinity,
        restL.trim() ? restL.length - restL.replace(/^\s+/, '').length : Infinity
      );
      if (lead === Infinity) lead = 0;
      chords = restC.slice(lead);
      lyric = restL.slice(lead);
      if (!chords.trim() && !lyric.trim()) return rows;
    }
    rows.push([chords, lyric]);
    return rows;
  }

  /**
   * Divide um par acordes/letra em trechos que começam em cada palavra, como no
   * site Louvores Cifrados: o acorde e a palavra quebram de linha juntos.
   */
  function segmentPair(chords, lyric) {
    chords = chords || '';
    lyric = lyric || '';
    var spans = [], m, re = /\S+/g;
    while ((m = re.exec(chords))) spans.push([m.index, m.index + m[0].length]);
    var starts = [], word = /\S+/g;
    while ((m = word.exec(lyric))) starts.push(m.index);
    spans.forEach(function (s) { if (s[0] >= lyric.length) starts.push(s[0]); });
    var cuts = [0];
    starts.sort(function (a, b) { return a - b; }).forEach(function (at) {
      // não corta um acorde ao meio nem cola dois acordes
      var busy = spans.some(function (s) { return s[0] < at && at <= s[1]; });
      if (!busy && at > cuts[cuts.length - 1]) cuts.push(at);
    });
    var end = Math.max(chords.length, lyric.length);
    return cuts.map(function (from, i) {
      var to = i + 1 < cuts.length ? cuts[i + 1] : end;
      var c = chords.slice(from, to), l = lyric.slice(from, to);
      while (c.length < to - from) c += ' ';
      while (l.length < to - from) l += ' ';
      return [c, l];
    });
  }

  function detectKey(text) {
    var blocks = parse(text);
    var last = null;
    for (var i = 0; i < blocks.length; i++) {
      if (!blocks[i].chords) continue;
      mapChords(blocks[i].chords, function (c) { last = c; return c; });
    }
    if (!last) return '';
    var s = simplifyChord(last.split('/')[0]);
    return s.replace(/(dim|aug)$/, '');
  }

  /* ---------- Diagramas de acordes ---------- */

  /** Intervalos (em semitons) de um acorde e quais são indispensáveis. */
  function chordNotes(chord) {
    var m = /^([A-G][#b]?)(.*)$/.exec(chord || '');
    if (!m || !isChord(chord)) return null;
    var rest = m[2], bass = null;
    var slash = /\/([A-G][#b]?)/.exec(rest);
    if (slash) { bass = noteIndex(slash[1]); rest = rest.replace(slash[0], ''); }
    var third = 4, fifth = 7, ext = [];
    if (/^(?:dim|º|°)/.test(rest)) {
      third = 3; fifth = 6;
      if (/7|º|°/.test(rest)) ext.push(9);
      rest = rest.replace(/^(?:dim|º|°)7?/, '');
    } else if (/^ø/.test(rest)) {
      third = 3; fifth = 6; ext.push(10); rest = rest.replace(/^ø7?/, '');
    } else if (/^(?:m(?!aj)|min|-(?!\d))/.test(rest)) {
      third = 3; rest = rest.replace(/^(?:min|m|-)/, '');
    } else if (/^(?:aug|\+)/.test(rest)) {
      fifth = 8; rest = rest.replace(/^(?:aug|\+)/, '');
    }
    if (/sus2/.test(rest)) { third = 2; rest = rest.replace('sus2', ''); }
    else if (/sus4?/.test(rest)) { third = 5; rest = rest.replace(/sus4?/, ''); }
    rest = rest.replace(/[()]/g, ' ').replace(/\//g, ' ');
    var power = /^\s*5(?![+\-#b])/.test(rest);
    if (/maj7|maj9|7M|M7|7\+|M9/.test(rest)) {
      ext.push(11);
      if (/9/.test(rest)) ext.push(2);
      rest = rest.replace(/maj7|maj9|7M|M7|7\+|M9|9/g, ' ');
    }
    var re = /(add|no|omit)?\s*([#b])?(\d{1,2})([+\-#b])?/g, t;
    while ((t = re.exec(rest))) {
      var n = +t[3];
      var alt = t[2] || t[4] || '';
      var d = (alt === '#' || alt === '+') ? 1 : (alt === 'b' || alt === '-') ? -1 : 0;
      if (t[1] === 'no' || t[1] === 'omit') { if (n === 3) third = null; if (n === 5) fifth = null; continue; }
      if (n === 5) { if (d) fifth = 7 + d; }
      else if (n === 4) { if (third === 4) third = 5; else ext.push(5 + d); }
      else if (n === 2) ext.push(2 + d);
      else if (n === 6) ext.push(9 + d);
      else if (n === 7) ext.push(10);
      else if (n === 9) { if (t[1] !== 'add' && !/[67]/.test(m[2]) && !d) ext.push(10); ext.push(2 + d); }
      else if (n === 11) { ext.push(5 + d); }
      else if (n === 13) { ext.push(10); ext.push(9 + d); }
    }
    if (power) third = null;
    var root = noteIndex(m[1]);
    var intervals = [0];
    if (third !== null) intervals.push(third);
    if (fifth !== null) intervals.push(fifth);
    ext.forEach(function (x) { if (intervals.indexOf(x) < 0) intervals.push(x); });
    // a quinta justa pode ser omitida quando há tensões
    var required = intervals.filter(function (x) { return !(x === 7 && intervals.length > 3); });
    return {
      root: root,
      bass: bass,
      intervals: intervals,
      notes: intervals.map(function (x) { return (root + x) % 12; }),
      required: required.map(function (x) { return (root + x) % 12; })
    };
  }

  var TUNINGS = {
    violao: { strings: [4, 9, 2, 7, 11, 4], bass: true },
    ukulele: { strings: [7, 0, 4, 9], bass: false },
    cavaco: { strings: [2, 7, 11, 2], bass: false }
  };

  /** Procura a posição mais confortável no braço. -1 = corda não tocada. */
  function fretShape(chord, instrument) {
    var info = chordNotes(chord);
    var tuning = TUNINGS[instrument];
    if (!info || !tuning) return null;
    var n = tuning.strings.length;
    var bassNote = info.bass !== null ? info.bass : info.root;
    var allowed = info.notes.slice();
    if (info.bass !== null && allowed.indexOf(info.bass) < 0) allowed.push(info.bass);
    var required = info.required.slice();
    // acordes com muitas notas: abre mão das menos importantes
    while (required.length > n) required.splice(required.length > 1 ? 1 : 0, 1);
    var best = null, bestScore = Infinity;

    for (var base = 1; base <= 10; base++) {
      var options = tuning.strings.map(function (open) {
        var list = tuning.bass ? [-1] : [];
        if (allowed.indexOf(open) >= 0) list.push(0);
        for (var f = base; f < base + 4; f++) {
          if (allowed.indexOf((open + f) % 12) >= 0) list.push(f);
        }
        return list;
      });
      var shape = [];
      (function walk(s) {
        if (s === n) { evaluate(shape); return; }
        for (var k = 0; k < options[s].length; k++) {
          shape[s] = options[s][k];
          walk(s + 1);
        }
      })(0);
    }

    function evaluate(shape) {
      var first = -1, i;
      for (i = 0; i < n; i++) if (shape[i] >= 0) { first = i; break; }
      if (first < 0) return;
      var present = {}, fretted = [], muted = first;
      for (i = first; i < n; i++) {
        if (shape[i] < 0) return; // sem cordas abafadas no meio
        present[(tuning.strings[i] + shape[i]) % 12] = true;
        if (shape[i] > 0) fretted.push(shape[i]);
      }
      if (n - first < 4) return;
      if (tuning.bass && (tuning.strings[first] + shape[first]) % 12 !== bassNote) return;
      for (i = 0; i < required.length; i++) if (!present[required[i]]) return;
      var min = fretted.length ? Math.min.apply(null, fretted) : 0;
      var max = fretted.length ? Math.max.apply(null, fretted) : 0;
      if (max - min > 3) return;
      var fingers = fretted.length, barre = false;
      var atMin = fretted.filter(function (f) { return f === min; }).length;
      if (atMin > 1) {
        var from = shape.indexOf(min);
        var openAfter = shape.slice(from).indexOf(0) >= 0;
        if (!openAfter) { fingers = fretted.length - atMin + 1; barre = true; }
      }
      if (fingers > 4) return;
      var open = shape.filter(function (f) { return f === 0; }).length;
      var score = max * 2 + (max - min) * 2 + fingers * 1.5 + muted * 3 + (barre ? 2 : 0) - open * 1.5;
      if (score < bestScore) { bestScore = score; best = shape.slice(); }
    }
    return best;
  }

  function fold(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  /** Busca por título, artista ou trecho da letra. */
  function searchSongs(songs, query) {
    var words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return songs.map(function (s) {
      var title = fold(s.title), meta = title + ' ' + fold(s.artist), all = meta + ' ' + fold(s.text);
      if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return null;
      var rank = words.every(function (w) { return title.indexOf(w) >= 0; }) ? 0
        : words.every(function (w) { return meta.indexOf(w) >= 0; }) ? 1 : 2;
      return { song: s, rank: rank };
    }).filter(Boolean).sort(function (a, b) {
      return a.rank - b.rank || a.song.title.localeCompare(b.song.title, 'pt');
    }).map(function (r) { return r.song; });
  }

  /** Entende comandos de voz em português. */
  function voiceCommand(phrase) {
    var original = String(phrase || '').trim();
    var f = fold(original).replace(/[.!?]+$/, '');
    if (/^(?:abrir |abre |mostrar |ver )?(?:(?:a |o |as |os |minha |meu |minhas |meus )*)(?:set ?lists?|repertorios?)$/.test(f)) return { action: 'setlists' };
    if (/^(?:abrir |abre |mostrar |ver )?(?:(?:as |os |minhas |meus )*)favorit[oa]s$/.test(f)) return { action: 'favorites' };
    if (/^(?:criar|nova) (?:uma )?(?:nova )?(?:cifra|musica)$/.test(f)) return { action: 'new' };
    var verb = /^(?:(?:eu )?(?:quero|queria|vamos) )?(?:tocar|toca|toque|buscar|busca|busque|procurar|procura|procure|pesquisar|pesquisa|pesquise|abrir|abre|abra|cifra)\s+(?:(?:a|o) )?(?:(?:cifra|musica|louvor|hino) )?(?:(?:de|da|do) )?/.exec(f);
    var query = verb ? original.slice(verb[0].length) : original;
    return { action: 'search', query: query.replace(/[.!?]+$/, '').trim() };
  }

  return {
    isChord: isChord,
    segmentPair: segmentPair,
    isChordLine: isChordLine,
    sectionName: sectionName,
    transposeChord: transposeChord,
    transposeKey: transposeKey,
    useFlats: useFlats,
    simplifyChord: simplifyChord,
    mapChords: mapChords,
    textSong: textSong, normalizeText: normalizeText, siteText: siteText,
    parse: parse,
    wrapPair: wrapPair,
    detectKey: detectKey,
    chordNotes: chordNotes,
    fretShape: fretShape,
    searchSongs: searchSongs,
    voiceCommand: voiceCommand,
    noteNames: { sharp: SHARP, flat: FLAT }
  };
});
