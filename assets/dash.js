// Motor dos dashboards de exemplo: dados fictícios estáveis, filtro de período, gráficos SVG com dica ao passar o mouse.
(function () {
  var C = window.DASH;
  var padrao = document.body.getAttribute('data-nome-padrao') || '';
  var nome = '';
  try { nome = (new URLSearchParams(location.search).get('nome') || '').replace(/\s+/g, ' ').trim().slice(0, 48); } catch (e) { nome = ''; }
  if (nome) {
    document.querySelectorAll('[data-nome]').forEach(function (el) { el.textContent = nome; });
    document.title = document.title.replace(padrao, nome);
  }
  var NS = 'http://www.w3.org/2000/svg';
  var DIAS = 180;

  // ---------- formatos
  var F = {
    brl: function (v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); },
    brl2: function (v) { return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
    int: function (v) { return Math.round(v).toLocaleString('pt-BR'); },
    pct: function (v) { return (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'; },
    txt: function (v) { return String(v); },
    dias: function (v) { return Math.round(v) + ' dias'; },
  };
  function fmt(nomeFmt, v) { return (F[nomeFmt] || F.int)(v); }

  // ---------- dados fictícios estáveis (mesma semente = mesmos números)
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var r = rng(C.semente || 7);
  var hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  var datas = [], valores = [];
  for (var i = DIAS - 1; i >= 0; i--) {
    var d = new Date(hoje.getTime() - i * 864e5);
    var idx = DIAS - 1 - i;
    var s = C.serie;
    var v = s.base * s.semana[d.getDay()] * (1 + s.tendencia * idx) * (1 + (r() - 0.5) * 2 * s.ruido);
    datas.push(d); valores.push(Math.max(0, s.inteiro ? Math.round(v) : v));
  }

  function soma(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function contexto(n) {
    var vals = valores.slice(-n), prev = valores.slice(-2 * n, -n);
    return { n: n, vals: vals, prev: prev, soma: soma(vals), somaPrev: soma(prev), media: soma(vals) / n, rnd: rng((C.semente || 7) + n) };
  }
  function dataCurta(d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }

  // ---------- tiles
  function tiles(ctx) {
    var el = document.getElementById('tiles');
    el.innerHTML = '';
    C.tiles.forEach(function (t) {
      var res = t.calc(ctx);
      var div = document.createElement('div');
      div.className = 'tile';
      var delta = '';
      if (res.anterior) {
        var p = (res.valor - res.anterior) / res.anterior;
        var sobe = p >= 0;
        delta = Math.abs(p) < 0.005 ? 'Estável vs. os ' + ctx.n + ' dias anteriores' : (sobe ? '▲ ' : '▼ ') + (Math.abs(p) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '% vs. os ' + ctx.n + ' dias anteriores';
      } else if (res.nota) delta = res.nota;
      div.innerHTML = '<div class="rotulo"></div><div class="valor"></div><div class="delta"></div>';
      div.children[0].textContent = t.rotulo;
      div.children[1].textContent = typeof res.valor === 'string' ? res.valor : fmt(t.fmt, res.valor);
      div.children[2].textContent = delta;
      el.appendChild(div);
    });
  }

  // ---------- escala
  function tetoBonito(v) {
    if (v <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e;
    var passos = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10], passo = passos.find(function (x) { return m <= x; }) || 10;
    return passo * e;
  }
  function el(tag, attrs, pai) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (pai) pai.appendChild(n); return n; }

  // ---------- linha
  function linha(ctx) {
    var box = document.getElementById('linha');
    box.innerHTML = '';
    var W = Math.max(300, box.clientWidth), H = 260, ml = 64, mr = 12, mt = 12, mb = 28;
    var vals = ctx.vals, ds = datas.slice(-ctx.n);
    var max = tetoBonito(Math.max.apply(null, vals) * 1.08);
    var X = function (i) { return ml + (vals.length === 1 ? 0 : i * (W - ml - mr) / (vals.length - 1)); };
    var Y = function (v) { return mt + (1 - v / max) * (H - mt - mb); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': C.serie.titulo + ' nos últimos ' + ctx.n + ' dias', tabindex: '0' }, box);
    for (var k = 0; k <= 4; k++) {
      var v = max * k / 4, y = Y(v);
      el('line', { x1: ml, x2: W - mr, y1: y, y2: y, stroke: 'var(--grid)', 'stroke-width': 1 }, svg);
      var t = el('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end' }, svg); t.textContent = fmt(C.serie.fmtEixo || C.serie.fmt, v);
    }
    var passos = Math.min(W < 520 ? 4 : 6, vals.length);
    for (var j = 0; j < passos; j++) {
      var ii = Math.round(j * (vals.length - 1) / Math.max(1, passos - 1));
      var tx = el('text', { x: X(ii), y: H - 8, 'text-anchor': j === 0 ? 'start' : j === passos - 1 ? 'end' : 'middle' }, svg); tx.textContent = dataCurta(ds[ii]);
    }
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    el('path', { d: d + 'L' + X(vals.length - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z', fill: 'var(--series-1)', 'fill-opacity': 0.1 }, svg);
    el('path', { d: d, fill: 'none', stroke: 'var(--series-1)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    var mira = el('line', { y1: mt, y2: H - mb, stroke: 'var(--text-secondary)', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 }, svg);
    var ponto = el('circle', { r: 5, fill: 'var(--series-1)', stroke: 'var(--surface-1)', 'stroke-width': 2, opacity: 0 }, svg);
    var dica = document.createElement('div'); dica.className = 'dica'; box.appendChild(dica);
    var alvo = el('rect', { x: ml, y: mt, width: W - ml - mr, height: H - mt - mb, fill: 'transparent' }, svg);
    var mostrar = function (i) {
      i = Math.max(0, Math.min(vals.length - 1, i));
      mira.setAttribute('x1', X(i)); mira.setAttribute('x2', X(i)); mira.setAttribute('opacity', 1);
      ponto.setAttribute('cx', X(i)); ponto.setAttribute('cy', Y(vals[i])); ponto.setAttribute('opacity', 1);
      dica.textContent = dataCurta(ds[i]) + ': ' + fmt(C.serie.fmt, vals[i]);
      dica.style.left = (X(i) / W * box.clientWidth) + 'px'; dica.style.top = (Y(vals[i]) / H * svg.getBoundingClientRect().height) + 'px';
      dica.classList.add('on'); svg._i = i;
    };
    var esconder = function () { mira.setAttribute('opacity', 0); ponto.setAttribute('opacity', 0); dica.classList.remove('on'); };
    var porX = function (ev) { var b = svg.getBoundingClientRect(); var px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - b.left) / b.width * W; return Math.round((px - ml) / ((W - ml - mr) / Math.max(1, vals.length - 1))); };
    alvo.addEventListener('mousemove', function (ev) { mostrar(porX(ev)); });
    alvo.addEventListener('touchstart', function (ev) { mostrar(porX(ev)); }, { passive: true });
    alvo.addEventListener('mouseleave', esconder);
    svg.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); mostrar((svg._i === undefined ? vals.length - 1 : svg._i) + (ev.key === 'ArrowRight' ? 1 : -1)); }
      if (ev.key === 'Escape') esconder();
    });
    svg.addEventListener('blur', esconder);
    // tabela de dados
    var t = document.getElementById('linha-dados');
    t.innerHTML = '<thead><tr><th>Dia</th><th class="num">' + C.serie.titulo + '</th></tr></thead><tbody>' +
      vals.map(function (v, i) { return '<tr><td>' + dataCurta(ds[i]) + '</td><td class="num">' + fmt(C.serie.fmt, v) + '</td></tr>'; }).reverse().join('') + '</tbody>';
  }

  // ---------- barras horizontais
  function barras(ctx) {
    var box = document.getElementById('barras');
    box.innerHTML = '';
    var itens = C.barras.itens(ctx);
    var W = Math.max(300, box.clientWidth), rot = Math.min(170, W * 0.38), mr = 92, alt = 24, gap = 14, mt = 4;
    var H = mt + itens.length * (alt + gap);
    var max = Math.max.apply(null, itens.map(function (x) { return x[1]; })) || 1;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': C.barras.titulo }, box);
    var dica = document.createElement('div'); dica.className = 'dica'; box.appendChild(dica);
    itens.forEach(function (it, i) {
      var y = mt + i * (alt + gap), w = Math.max(2, (W - rot - mr) * it[1] / max), rr = Math.min(4, w / 2);
      var lb = el('text', { x: 0, y: y + alt / 2 + 4, class: 'rotulo-barra' }, svg); lb.textContent = it[0];
      var x0 = rot, x1 = rot + w;
      var b = el('path', { d: 'M' + x0 + ' ' + y + 'H' + (x1 - rr) + 'Q' + x1 + ' ' + y + ' ' + x1 + ' ' + (y + rr) + 'V' + (y + alt - rr) + 'Q' + x1 + ' ' + (y + alt) + ' ' + (x1 - rr) + ' ' + (y + alt) + 'H' + x0 + 'Z', fill: 'var(--series-1)' }, svg);
      var vt = el('text', { x: x1 + 8, y: y + alt / 2 + 4 }, svg); vt.textContent = fmt(C.barras.fmt, it[1]);
      var alvo = el('rect', { x: 0, y: y - gap / 2, width: W, height: alt + gap, fill: 'transparent' }, svg);
      alvo.addEventListener('mousemove', function () {
        dica.textContent = it[0] + ': ' + fmt(C.barras.fmt, it[1]) + (it[2] ? ' (' + it[2] + ')' : '');
        dica.style.left = ((x0 + x1) / 2 / W * box.clientWidth) + 'px'; dica.style.top = (y / H * svg.getBoundingClientRect().height) + 'px';
        dica.classList.add('on'); b.setAttribute('fill-opacity', 0.85);
      });
      alvo.addEventListener('mouseleave', function () { dica.classList.remove('on'); b.setAttribute('fill-opacity', 1); });
    });
  }

  // ---------- tabela
  var ICONES = {
    alerta: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.5 15 14H1L8 1.5Zm-.8 4.5v4h1.6V6H7.2Zm0 5.2v1.6h1.6v-1.6H7.2Z"/></svg>',
    critico: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm2.8 4.3L9.1 8l1.7 2.7-1.1 1.1L8 9.1l-2.7 1.7-1.1-1.1L6.9 8 5.2 5.3l1.1-1.1L8 6.9l2.7-1.7 1.1 1.1Z"/></svg>',
  };
  function tabela(ctx) {
    var t = document.getElementById('tabela');
    var cols = C.tabela.colunas;
    var linhas = C.tabela.linhas(ctx);
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    t.innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th' + (c.num ? ' class="num"' : '') + '>' + esc(c.nome) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      linhas.map(function (l) {
        return '<tr>' + l.map(function (v, i) {
          var c = cols[i];
          if (v && typeof v === 'object' && v.status) return '<td><span class="status ' + v.status + '">' + ICONES[v.status] + esc(v.texto) + '</span></td>';
          return '<td' + (c.num ? ' class="num"' : '') + '>' + esc(typeof v === 'number' ? fmt(c.fmt, v) : v) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
  }

  // ---------- período
  var atual = 30;
  function render() { var ctx = contexto(atual); tiles(ctx); linha(ctx); barras(ctx); tabela(ctx);
    document.querySelectorAll('[data-periodo-texto]').forEach(function (e) { e.textContent = 'últimos ' + atual + ' dias'; }); }
  document.querySelectorAll('.periodo button').forEach(function (b) {
    b.addEventListener('click', function () {
      atual = Number(b.getAttribute('data-dias'));
      document.querySelectorAll('.periodo button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      render();
    });
  });
  var agora = new Date();
  document.getElementById('atualizado').textContent = 'Atualizado automaticamente hoje às ' + String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
  render();
  var tempo = null;
  window.addEventListener('resize', function () { clearTimeout(tempo); tempo = setTimeout(render, 150); });
})();
