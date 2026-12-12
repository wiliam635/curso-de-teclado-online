/* Safari do iOS 10: importar e exportar por texto, e esconder o PDF. */
(function () {
  'use strict';
  var STORE = 'adorechords';
  var m = /var STORE = '([^']+)'/;
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'app.js', false);
  try { xhr.send(); STORE = (m.exec(xhr.responseText) || [0, STORE])[1]; } catch (e) { /* mantém */ }

  function panel(title, html) {
    var box = document.createElement('div');
    box.className = 'webpanel';
    box.innerHTML = '<h2>' + title + '</h2>' + html + '<button class="btn soft block" data-web="close">Fechar</button>';
    box.querySelector('[data-web=close]').onclick = function () { document.body.removeChild(box); };
    document.body.appendChild(box);
    return box;
  }
  // Lê a página de uma cifra (HTML) e devolve { title, artist, key, text }
  function parsePage(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var pres = doc.querySelectorAll('pre'), pre = null, size = 0, i, n;
    for (i = 0; i < pres.length; i++) {
      n = pres[i].textContent.length;
      if (n > size) { size = n; pre = pres[i]; }
    }
    if (!pre) return null;
    var text;
    if (pre.children.length > 1) { // cada linha é um <span>: o texto puro juntaria tudo
      var lines = [];
      for (i = 0; i < pre.children.length; i++) {
        var label = pre.children[i].querySelector && pre.children[i].querySelector('.song-section-label');
        lines.push((label ? label.textContent : pre.children[i].textContent).replace(/ /g, ' ').replace(/\s+$/, ''));
      }
      text = lines.join('\n');
    } else text = pre.textContent;
    var h1 = doc.querySelector('h1'), meta = doc.querySelector('.song-meta');
    var artist = doc.querySelector('.song-profile p');
    var key = meta && /Tom:\s*([A-G][#b]?m?)/.exec(meta.textContent);
    var title = (h1 ? h1.textContent : (doc.title || '')).replace(/\s*[–-]\s*Cifra.*$/i, '').trim();
    return { title: title, artist: artist ? artist.textContent.trim() : '', key: key ? key[1] : '', text: text };
  }
  function importLink(url, box) {
    var status = box.querySelector('[data-web=status]');
    if (!/^https?:\/\/\S+$/i.test(url)) { status.textContent = 'Cole um endereço que comece com http.'; return; }
    status.textContent = 'Buscando a cifra…';
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http');
      return r.text();
    }).then(function (html) {
      var song = parsePage(html);
      if (!song || !song.text.trim()) { status.textContent = 'Não encontrei uma cifra nessa página. Copie o texto e cole abaixo.'; return; }
      document.body.removeChild(box);
      window.App.importSong(song.title, song.text, song.artist, song.key);
    }, function () {
      status.textContent = 'Este site não permite ler a cifra direto pelo link. Copie o texto da página e cole abaixo.';
    });
  }
  function importPanel() {
    var box = panel('Importar cifra', '<p>Cole o <b>link</b> da cifra (ex.: louvorescifrados.com.br):</p>' +
      '<input type="url" data-web="link" placeholder="https://" autocapitalize="off" autocorrect="off">' +
      '<button class="btn block" data-web="go">Puxar do link</button><p data-web="status"></p>' +
      '<p>Ou cole o texto da cifra, ou de um backup:</p><textarea></textarea>' +
      '<button class="btn block" data-web="ok">Importar texto colado</button>' +
      '<p><a href="https://www.google.com/search?q=cifra" target="_blank" rel="noopener">Procurar uma cifra no Google</a> (abre em outra aba; depois volte e cole o link)</p>' +
      '<p>Arquivo:</p><input type="file">');
    function run(text, name) {
      if (!text.trim()) return;
      document.body.removeChild(box);
      window.App.importText(text, name);
    }
    box.querySelector('[data-web=go]').onclick = function () { importLink(box.querySelector('[data-web=link]').value.trim(), box); };
    box.querySelector('[data-web=ok]').onclick = function () { run(box.querySelector('textarea').value, 'colado.txt'); };
    box.querySelector('input[type=file]').onchange = function () {
      var file = this.files[0], reader = new FileReader();
      if (!file) return;
      reader.onload = function () { run(String(reader.result), file.name); };
      reader.readAsText(file);
    };
  }
  // O Safari antigo não salva nem abre arquivos: a setlist e o backup viajam como texto.
  function textPanel(title, content) {
    var box = panel(title, '<p>Toque em <b>Copiar</b> e cole em uma Nota, e-mail ou WhatsApp. Para carregar, use ' +
      '<b>Carregar setlist salva</b> na aba Setlist e cole o texto.</p>' +
      '<button class="btn block" data-web="copy">Copiar</button><p data-web="status"></p><textarea></textarea>');
    var area = box.querySelector('textarea');
    area.value = content;
    box.querySelector('[data-web=copy]').onclick = function () {
      var ok = false;
      area.focus();
      area.setSelectionRange(0, area.value.length);
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      box.querySelector('[data-web=status]').textContent = ok ? 'Copiado.' : 'Toque e segure no texto, escolha Selecionar Tudo e Copiar.';
    };
  }
  window.webShare = function (content) {
    var sheet = document.getElementById('overlay');
    if (sheet) sheet.hidden = true;
    textPanel('Salvar setlist ou cifra', content);
  };
  function exportPanel() {
    window.App.flush();
    var data = JSON.parse(localStorage.getItem(STORE) || '{}');
    textPanel('Backup', JSON.stringify({ app: 'adorechords', version: 1,
      songs: data.songs || [], setlists: data.setlists || [] }));
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-act]');
    var act = el && el.getAttribute('data-act');
    if (act !== 'import' && act !== 'export' && act !== 'web') return;
    e.stopPropagation();
    e.preventDefault();
    if (act === 'export') exportPanel(); else importPanel();
  }, true);

  // o botão de PDF não existe aqui: vira "Colar cifra"
  function swapButtons() {
    var list = document.querySelectorAll('[data-act=pdf]');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      b.setAttribute('data-act', 'import');
      var last = b.lastChild;
      if (last && last.nodeType === 3) last.nodeValue = 'Colar cifra';
    }
  }
  swapButtons();
  new MutationObserver(swapButtons).observe(document.getElementById('screen'), { childList: true, subtree: true });

  var cache = window.applicationCache;
  if (cache) {
    cache.addEventListener('cached', function () { window.App.toast('Pronto para usar sem internet.'); });
    cache.addEventListener('updateready', function () { window.App.toast('Atualização baixada. Feche e abra o app.'); });
    // Diagnóstico: mostra em que ponto a gravação parou, para mandar uma foto.
    var steps = [];
    ['checking', 'downloading', 'progress', 'noupdate', 'obsolete'].forEach(function (name) {
      cache.addEventListener(name, function (e) {
        var t = name === 'progress' ? 'progress ' + e.loaded + '/' + e.total : name;
        if (name === 'progress') steps = steps.filter(function (x) { return x.indexOf('progress') !== 0; });
        steps.push(t);
      });
    });
    cache.addEventListener('error', function (e) {
      if (!navigator.onLine) return;
      var info = ['etapas: ' + (steps.join(', ') || 'nenhuma'), 'estado: ' + cache.status,
        'aberto pelo: ' + (navigator.standalone ? 'ícone' : 'navegador')];
      ['reason', 'status', 'url', 'message'].forEach(function (k) { if (e && e[k]) info.push(k + ': ' + e[k]); });
      window.alert('Não foi possível guardar para uso sem internet.\n\n' + info.join('\n'));
    });
  }
})();
