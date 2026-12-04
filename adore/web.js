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
  function importPanel() {
    var box = panel('Importar', '<p>Cole o conteúdo de um backup ou de uma cifra.</p><textarea></textarea>' +
      '<button class="btn block" data-web="ok">Importar texto colado</button><p>Ou escolha um arquivo:</p><input type="file">');
    function run(text, name) {
      if (!text.trim()) return;
      document.body.removeChild(box);
      window.App.importText(text, name);
    }
    box.querySelector('[data-web=ok]').onclick = function () { run(box.querySelector('textarea').value, 'colado.txt'); };
    box.querySelector('input').onchange = function () {
      var file = this.files[0], reader = new FileReader();
      if (!file) return;
      reader.onload = function () { run(String(reader.result), file.name); };
      reader.readAsText(file);
    };
  }
  function exportPanel() {
    window.App.flush();
    var data = JSON.parse(localStorage.getItem(STORE) || '{}');
    var box = panel('Backup', '<p>Selecione tudo, copie e guarde em uma nota ou e-mail.</p><textarea readonly></textarea>');
    box.querySelector('textarea').value = JSON.stringify({ app: 'adorechords', version: 1,
      songs: data.songs || [], setlists: data.setlists || [] });
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-act]');
    var act = el && el.getAttribute('data-act');
    if (act !== 'import' && act !== 'export') return;
    e.stopPropagation();
    e.preventDefault();
    if (act === 'import') importPanel(); else exportPanel();
  }, true);

  var cache = window.applicationCache;
  if (cache) {
    cache.addEventListener('cached', function () { window.App.toast('Pronto para usar sem internet.'); });
    cache.addEventListener('updateready', function () { window.App.toast('Atualização baixada. Feche e abra o app.'); });
    cache.addEventListener('error', function () {
      if (navigator.onLine) window.App.toast('Não foi possível guardar para uso sem internet.');
    });
  }
})();
