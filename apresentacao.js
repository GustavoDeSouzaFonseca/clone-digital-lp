/* Apresentação da página "pronto": liga as animações por tela, o passo a passo, os pontos e as setas do teclado. */
(function () {
  var d = document, raiz = d.documentElement;
  var telas = [].slice.call(d.querySelectorAll('[data-nome]'));
  var parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!telas.length) return;

  [].forEach.call(d.querySelectorAll('.s h2'), function (h) {
    var ps = h.textContent.trim().split(/\s+/); h.textContent = '';
    ps.forEach(function (p, i) {
      var s = d.createElement('span'); s.className = 'p'; s.style.setProperty('--i', i); s.textContent = p;
      h.appendChild(s); h.appendChild(d.createTextNode(' '));
    });
  });
  [].forEach.call(d.querySelectorAll('.fichas, .conds, .mural, .escolha, .ap-testes, .s--hero .s__txt'), function (g) {
    [].forEach.call(g.children, function (e, i) { e.style.setProperty('--i', i); });
  });

  var passos = d.querySelector('.ap-passos'), itens = [].slice.call(d.querySelectorAll('.passo')), trilho = d.querySelectorAll('.ap-passos__trilho i');
  if (!parado) {
    raiz.classList.add('anima');
    itens.forEach(function (_, i) {
      var m = d.createElement('span'); m.className = 'ap-parada'; m.style.top = (i * 100) + 'svh'; passos.appendChild(m);
    });
  }

  var linha = d.createElement('div'); linha.className = 'ap-linha'; d.body.appendChild(linha);
  var nav = d.createElement('nav'); nav.className = 'ap-pontos'; nav.setAttribute('aria-label', 'Telas');
  telas.concat([d.getElementById('comprar')]).forEach(function (t) {
    if (!t) return;
    var a = d.createElement('a'); a.href = '#' + t.id; a.title = t.dataset.nome || 'Comprar'; a.setAttribute('aria-label', a.title); nav.appendChild(a);
  });
  d.body.appendChild(nav);

  var espera = false;
  function medir() {
    espera = false;
    var alt = window.innerHeight, total = raiz.scrollHeight - alt;
    linha.style.transform = 'scaleX(' + (total > 0 ? Math.min(1, window.scrollY / total) : 0) + ')';
    if (!parado && passos) {
      var n = Math.max(0, Math.min(itens.length - 1, Math.round(-passos.getBoundingClientRect().top / alt)));
      itens.forEach(function (p, i) { p.classList.toggle('agora', i === n); p.classList.toggle('ja', i < n); if (trilho[i]) trilho[i].classList.toggle('cheio', i <= n); });
    }
    telas.forEach(function (t) { var r = t.getBoundingClientRect(); if (r.top < alt * 0.7 && r.bottom > alt * 0.1) t.classList.add('on'); });
    var atual = null;
    [].forEach.call(nav.children, function (a) {
      if (d.getElementById(a.hash.slice(1)).getBoundingClientRect().top <= alt / 2) atual = a;
      a.removeAttribute('aria-current');
    });
    if (atual) atual.setAttribute('aria-current', 'true');
    raiz.classList.toggle('ap-inicio', window.scrollY < alt * 0.5);
  }
  function pedir() { if (!espera) { espera = true; requestAnimationFrame(medir); } }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  medir();

  // Depois que a abertura carrega, adianta as fotos das próximas telas para nenhuma aparecer em branco.
  function adiantar() { [].forEach.call(d.querySelectorAll('main img[loading="lazy"]'), function (i) { i.loading = 'eager'; }); }
  if (d.readyState === 'complete') adiantar(); else window.addEventListener('load', adiantar);

  // Vídeo opcional: só é criado, e só baixa, se a pessoa tocar.
  var play = d.getElementById('filme-play');
  if (play) play.addEventListener('click', function () {
    var v = d.createElement('video');
    v.src = play.dataset.src; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.setAttribute('aria-label', 'Vídeo feito com o clone de IA do Gustavo');
    d.getElementById('filme').replaceChildren(v); v.focus();
    var r = v.play(); if (r && r.catch) r.catch(function () {});
    if (window.fbq) window.fbq('trackCustom', 'VideoOpcional_Play');
    if (window.gtag) window.gtag('event', 'VideoOpcional_Play');
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (!es[0].isIntersecting) v.pause(); }).observe(v);
  });

  // Setas para o lado passam a tela, como em uma apresentação.
  d.addEventListener('keydown', function (e) {
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (d.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName)) return;
    var comprar = d.getElementById('comprar'), lim = comprar ? comprar.offsetTop : Infinity;
    var pontos = [];
    telas.forEach(function (t) { var y = t.getBoundingClientRect().top + window.scrollY; if (t === passos && !parado) itens.forEach(function (_, i) { pontos.push(y + i * window.innerHeight); }); else pontos.push(y); });
    if (pontos.length) pontos[0] = 0;
    pontos.push(lim);
    var y = window.scrollY, alvo = e.key === 'ArrowRight' ? pontos.filter(function (p) { return p > y + 8; })[0] : pontos.filter(function (p) { return p < y - 8; }).pop();
    if (alvo === undefined) return;
    e.preventDefault(); window.scrollTo({ top: alvo, behavior: parado ? 'auto' : 'smooth' });
  });
})();
