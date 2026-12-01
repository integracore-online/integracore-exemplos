// Personaliza o site de exemplo com o nome da empresa vindo do link (?nome=...).
(function () {
  var padrao = document.body.getAttribute('data-nome-padrao') || '';
  var nome = '';
  try { nome = (new URLSearchParams(location.search).get('nome') || '').replace(/\s+/g, ' ').trim().slice(0, 48); } catch (e) { nome = ''; }
  var final = nome || padrao;
  if (nome) {
    document.querySelectorAll('[data-nome]').forEach(function (el) { el.textContent = nome; });
    document.title = document.title.replace(padrao, nome);
  }
  var h1 = document.querySelector('.hero h1');
  if (h1) h1.style.setProperty('--len', String(Math.max(6, final.length)));

  var aviso = document.querySelector('.aviso');
  var timer = null;
  document.querySelectorAll('[data-acao]').forEach(function (b) {
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (!aviso) return;
      aviso.textContent = b.getAttribute('data-acao').replace(/\{nome\}/g, final);
      aviso.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(function () { aviso.classList.remove('on'); }, 4500);
    });
  });
})();
