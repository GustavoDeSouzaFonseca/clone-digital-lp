/* Clone Digital · comportamento da página (site-v1).
 * Lê a configuração do bloco <script id="config" type="application/json">, que o
 * ferramentas/montar_site.py escreve a partir de dados.json. Sem configuração, a
 * página abre inteira e o botão de pagamento avisa que o link falta (modo prévia).
 * Nada aqui guarda dado pessoal: só a escolha de cookies, se a página já foi aberta
 * inteira e as UTMs do anúncio (na sessão), no próprio navegador do visitante.
 */
(function () {
  'use strict';

  var doc = document;
  var PADRAO = {
    checkoutUrl: '',
    pixelId: '',
    gaId: '',
    videoUrl: '',
    capaUrl: '',
    pitchSegundos: null,
    whatsapp: '',
    previa: true,
    faltam: [],
    repasse: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'sck', 'v']
  };

  function lerConfig() {
    var el = doc.getElementById('config');
    var c = {};
    if (el) {
      try { c = JSON.parse(el.textContent) || {}; } catch (e) { c = {}; }
    }
    Object.keys(PADRAO).forEach(function (k) { if (!(k in c)) c[k] = PADRAO[k]; });
    return c;
  }
  var CONFIG = lerConfig();

  function preenchido(v) {
    if (typeof v !== 'string') return false;
    var t = v.trim();
    return t !== '' && t.charAt(0) !== '[' && t.indexOf('{{') === -1;
  }

  var guardar = {
    ler: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    gravar: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* navegador sem armazenamento */ } }
  };

  /* ---------- Medição (só depois do "Aceitar") ---------- */
  function carregarPixel() {
    var id = String(CONFIG.pixelId || '');
    if (window.fbq || !/^\d{6,20}$/.test(id)) return;
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, doc, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', id);
    window.fbq('track', 'PageView');
    if (doc.body.getAttribute('data-pagina') === 'venda') {
      window.fbq('track', 'ViewContent', { content_name: 'Clone Digital' });
    }
  }

  /* Google Analytics 4: só com GA_ID preenchido e só depois do "Aceitar" */
  function carregarGA() {
    var id = String(CONFIG.gaId || '');
    if (window.gtag || !/^G-[A-Z0-9]{4,20}$/.test(id)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
    var t = doc.createElement('script');
    t.async = true;
    t.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    doc.head.appendChild(t);
  }

  function medir() { carregarPixel(); carregarGA(); }

  function evento(nome, dados) {
    if (typeof window.fbq === 'function') window.fbq('trackCustom', nome, dados || {});
    if (typeof window.gtag === 'function') window.gtag('event', nome, dados || {});
  }

  /* ---------- Cookies ---------- */
  function cookies() {
    var caixa = doc.getElementById('cookies');
    var escolha = guardar.ler('cp_cookies');
    if (escolha === 'sim') medir();
    if (CONFIG.gaId) Array.prototype.forEach.call(doc.querySelectorAll('[data-so-ga]'), function (el) { el.hidden = false; });
    if (!caixa) return;
    if (escolha === null) caixa.hidden = false;
    caixa.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cookies]');
      if (!b) return;
      var v = b.getAttribute('data-cookies') === 'sim' ? 'sim' : 'nao';
      guardar.gravar('cp_cookies', v);
      caixa.hidden = true;
      if (v === 'sim') {
        medir();
        if (typeof window.fbq === 'function') window.fbq('consent', 'grant');
      } else {
        if (typeof window.fbq === 'function') window.fbq('consent', 'revoke');
        if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: 'denied' });
      }
      atualizarBarraFixa();
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-abrir-cookies]'), function (b) {
      b.addEventListener('click', function () { caixa.hidden = false; atualizarBarraFixa(); });
    });
  }

  /* ---------- UTMs: guarda as do anúncio e repassa à Kiwify ---------- */
  function rastreio() {
    var chave = 'cp_rastreio';
    var atuais = {};
    var params = new URLSearchParams(window.location.search);
    (CONFIG.repasse || []).forEach(function (k) {
      var v = params.get(k);
      if (v) atuais[k] = v.slice(0, 200);
    });
    if (Object.keys(atuais).length) {
      try { window.sessionStorage.setItem(chave, JSON.stringify(atuais)); } catch (e) { /* sem sessão */ }
      return atuais;
    }
    try { return JSON.parse(window.sessionStorage.getItem(chave) || '{}') || {}; } catch (e) { return {}; }
  }

  function urlDoCheckout() {
    var url;
    try { url = new URL(CONFIG.checkoutUrl); } catch (e) { return CONFIG.checkoutUrl; }
    var salvos = rastreio();
    // A Kiwify não lê `v`; a variante da página vai no campo `s1`, que ela lê (kiwify.md K61, K65).
    var nomes = { v: 's1' };
    Object.keys(salvos).forEach(function (k) {
      var nome = nomes[k] || k;
      if (!url.searchParams.has(nome)) url.searchParams.set(nome, salvos[k]);
    });
    return url.toString();
  }

  /* ---------- Variante da dobra 1 (?v=) ---------- */
  var varianteAtual = 'padrao';
  function aplicarVariante() {
    var v = (new URLSearchParams(window.location.search).get('v') || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!v) return;
    var molde = doc.getElementById('variantes');
    if (!molde || !molde.content) return;
    var bloco = molde.content.querySelector('[data-variante="' + v + '"]');
    if (!bloco) return;
    ['eyebrow', 'h1', 'sub'].forEach(function (campo) {
      var origem = bloco.querySelector('[data-campo="' + campo + '"]');
      var destino = doc.querySelector('[data-v="' + campo + '"]');
      if (origem && destino) destino.textContent = origem.textContent;
    });
    varianteAtual = v;
    doc.documentElement.setAttribute('data-variante', v);
  }

  /* ---------- Revelar a página no preço do vídeo ---------- */
  var revelado = false;
  var comprarVisivel = false;
  // v3: quem assistiu até o preço vê a página aberta por 24 horas naquele navegador; depois, assiste de novo.
  var VALIDADE_REVELADO = 24 * 60 * 60 * 1000;
  function reveladoValido() {
    var ate = Number(guardar.ler('cp_revelado_ate'));
    return ate > Date.now();
  }

  function revelar() {
    if (revelado) return;
    revelado = true;
    Array.prototype.forEach.call(doc.querySelectorAll('[data-depois-do-pitch]'), function (el) { el.hidden = false; });
    guardar.gravar('cp_revelado_ate', String(Date.now() + VALIDADE_REVELADO));
    atualizarBarraFixa();
  }

  function atualizarBarraFixa() {
    var barra = doc.getElementById('barra-fixa');
    if (!barra) return;
    var caixaCookies = doc.getElementById('cookies');
    var cookiesAbertos = !!(caixaCookies && !caixaCookies.hidden);
    barra.hidden = !(revelado && !comprarVisivel && !cookiesAbertos);
  }

  function irPara(id) {
    var alvo = doc.getElementById(id);
    if (!alvo) return false;
    var escondido = alvo.closest('[data-depois-do-pitch]');
    if (escondido && escondido.hidden) return false;
    window.requestAnimationFrame(function () {
      alvo.scrollIntoView({ block: 'start' });
      var foco = alvo.querySelector('h2, h1') || alvo;
      if (!foco.hasAttribute('tabindex')) foco.setAttribute('tabindex', '-1');
      foco.focus({ preventScroll: true });
    });
    return true;
  }

  function linksInternos() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (!id) return;
      if (irPara(id)) {
        e.preventDefault();
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', '#' + id);
      }
    });
    window.addEventListener('hashchange', function () { irPara(window.location.hash.slice(1)); });
  }

  /* ---------- Vídeo ---------- */
  var comSom = false;
  var marcos = { 25: false, 50: false, 75: false };
  var pitchVisto = false;

  /* A página abre no preço com ou sem som; os eventos de vídeo só contam depois do "ouvir". */
  function progresso(t, dur) {
    if (!isFinite(t)) return;
    var ps = Number(CONFIG.pitchSegundos);
    if (ps > 0 && t >= ps) revelar();
    if (!comSom) return;
    if (dur && isFinite(dur) && dur > 0) {
      [25, 50, 75].forEach(function (m) {
        if (!marcos[m] && (t / dur) * 100 >= m) { marcos[m] = true; evento('VSL_' + m, { variante: varianteAtual }); }
      });
    }
    if (!pitchVisto && ps > 0 && t >= ps) {
      pitchVisto = true;
      evento('VSL_Pitch', { variante: varianteAtual });
    }
  }

  var ICONE_SOM = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1A9 9 0 0 0 14 3.2z"/></svg>';

  // v3: sem os controles do navegador. A barra é nossa e não deixa pular:
  // anda rápido no começo e desacelera (raiz quadrada do tempo assistido).
  function barraVisual(t, dur) {
    if (!dur || !isFinite(dur) || dur <= 0) return 0;
    var p = Math.min(1, Math.max(0, t / dur));
    return Math.sqrt(p);
  }

  function montarMp4(caixa, url) {
    var v = doc.createElement('video');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('controlslist', 'nodownload nofullscreen noplaybackrate noremoteplayback');
    v.disableRemotePlayback = true;
    v.muted = true;
    v.autoplay = true;
    v.controls = false;
    v.preload = 'metadata';
    if (preenchido(CONFIG.capaUrl)) v.poster = CONFIG.capaUrl;
    v.src = url;
    caixa.appendChild(v);

    var barra = doc.createElement('div');
    barra.className = 'player__barra';
    barra.setAttribute('aria-hidden', 'true');
    barra.innerHTML = '<span></span>';
    var preenche = barra.firstChild;
    caixa.appendChild(barra);

    var pausa = doc.createElement('button');
    pausa.type = 'button';
    pausa.className = 'player__pausa';
    pausa.hidden = true;
    pausa.innerHTML = '<span>▶ Toque para continuar</span>';
    caixa.appendChild(pausa);

    var som = doc.createElement('button');
    som.type = 'button';
    som.className = 'player__som';
    som.innerHTML = ICONE_SOM + '<span>Toque para ouvir do começo</span>';
    caixa.appendChild(som);

    // o ponto mais longe assistido de verdade; o vídeo nunca passa dele por pulo
    var maxVisto = 0;
    var corrigindo = false;
    v.addEventListener('seeking', function () {
      if (corrigindo) { corrigindo = false; return; }
      if (v.currentTime > maxVisto + 1) { corrigindo = true; v.currentTime = maxVisto; }
    });
    v.addEventListener('ratechange', function () { if (v.playbackRate !== 1) v.playbackRate = 1; });

    som.addEventListener('click', function (e) {
      e.stopPropagation();
      maxVisto = 0;
      corrigindo = true;
      v.currentTime = 0;
      v.muted = false;
      var p = v.play();
      if (p && p.catch) p.catch(function () { pausa.hidden = false; });
      som.remove();
      if (!comSom) { comSom = true; evento('VSL_Play', { variante: varianteAtual }); }
    });

    // depois do "ouvir", tocar no vídeo pausa e continua
    function alternar() {
      if (som.parentNode) return;
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    }
    v.addEventListener('click', alternar);
    pausa.addEventListener('click', function (e) { e.stopPropagation(); alternar(); });
    v.addEventListener('pause', function () { if (!som.parentNode && !v.ended) pausa.hidden = false; });
    v.addEventListener('play', function () { pausa.hidden = true; });

    v.addEventListener('timeupdate', function () {
      if (!v.seeking && v.currentTime <= maxVisto + 1.5) maxVisto = Math.max(maxVisto, v.currentTime);
      preenche.style.width = (barraVisual(v.currentTime, v.duration) * 100).toFixed(2) + '%';
      progresso(maxVisto, v.duration);
    });
    // se o vídeo não carregar, a página não pode ficar sem preço nem botão
    v.addEventListener('error', function () { revelar(); });
    var inicio = v.play();
    if (inicio && inicio.catch) inicio.catch(function () { /* autoplay bloqueado: o botão continua */ });
  }

  function idDoYoutube(url) {
    var m = String(url).match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }

  // YouTube: nada do YouTube carrega antes do toque. A página mostra uma capa
  // (a URL_DA_CAPA, se houver) e só depois do toque baixa a API e o player.
  // O recomendado continua sendo MP4 no próprio domínio (C9 L10, 16/12/2026).
  function montarYoutube(caixa, id) {
    var capa = doc.createElement('button');
    capa.type = 'button';
    capa.className = 'player__capa';
    if (preenchido(CONFIG.capaUrl)) capa.style.backgroundImage = 'url(' + JSON.stringify(CONFIG.capaUrl) + ')';
    capa.innerHTML = '<span class="player__som">' + ICONE_SOM + '<span>Toque para ver o vídeo</span></span>';
    capa.addEventListener('click', function () {
      if (capa.parentNode) capa.parentNode.removeChild(capa);
      carregarYoutube(caixa, id);
    }, { once: true });
    caixa.appendChild(capa);
  }

  function carregarYoutube(caixa, id) {
    var alvo = doc.createElement('div');
    alvo.id = 'yt-player';
    caixa.appendChild(alvo);
    var relogio = null;
    window.onYouTubeIframeAPIReady = function () {
      var player = new window.YT.Player('yt-player', {
        videoId: id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1 },
        events: {
          onReady: function (e) { try { e.target.playVideo(); } catch (err) {} },
          onStateChange: function (e) {
            if (e.data === 1) {
              if (!comSom) { comSom = true; evento('VSL_Play', { variante: varianteAtual }); }
              if (!relogio) relogio = window.setInterval(function () { progresso(player.getCurrentTime(), player.getDuration()); }, 1000);
            } else if (relogio) {
              window.clearInterval(relogio);
              relogio = null;
            }
          }
        }
      });
    };
    var s = doc.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    doc.head.appendChild(s);
  }

  function montarVideo() {
    var caixa = doc.getElementById('player');
    if (!caixa) return false;
    if (!preenchido(CONFIG.videoUrl)) {
      caixa.classList.add('player--vazio');
      caixa.innerHTML = '<div><strong>A VSL entra aqui</strong>Falta o vídeo (URL_DO_VIDEO em dados.json).</div>';
      return false;
    }
    var yt = idDoYoutube(CONFIG.videoUrl);
    if (yt) montarYoutube(caixa, yt); else montarMp4(caixa, CONFIG.videoUrl);
    return true;
  }

  /* ---------- Compra: 4 caixas e o botão da Kiwify ---------- */
  function compra() {
    var form = doc.getElementById('aceites');
    if (!form) return;
    var caixas = form.querySelectorAll('input[type="checkbox"][data-aceite]');
    var botao = doc.getElementById('ir-pagar');
    var ajuda = doc.getElementById('ajuda-aceite');

    function todas() { return Array.prototype.every.call(caixas, function (c) { return c.checked; }); }
    function atualizar() {
      var ok = todas();
      botao.setAttribute('aria-disabled', ok ? 'false' : 'true');
      botao.classList.toggle('botao--bloqueado', !ok);
      ajuda.classList.remove('ajuda--alerta');
      ajuda.textContent = ok ? 'Tudo certo. O pagamento abre na Kiwify.' : 'Marque as 4 caixas para liberar o botão.';
    }
    form.addEventListener('change', atualizar);
    atualizar();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!todas()) {
        var primeira = Array.prototype.filter.call(caixas, function (c) { return !c.checked; })[0];
        if (primeira) primeira.focus();
        ajuda.textContent = 'Falta marcar ' + Array.prototype.filter.call(caixas, function (c) { return !c.checked; }).length + ' caixa(s) para seguir.';
        ajuda.classList.add('ajuda--alerta');
        return;
      }
      if (!preenchido(CONFIG.checkoutUrl)) {
        ajuda.textContent = 'Prévia: o link da Kiwify ainda não foi configurado (LINK_CHECKOUT_KIWIFY em dados.json).';
        ajuda.classList.add('ajuda--alerta');
        return;
      }
      var destino = urlDoCheckout();
      evento('CliqueComprar', { variante: varianteAtual });
      window.setTimeout(function () { window.location.assign(destino); }, typeof window.fbq === 'function' ? 300 : 0);
    });
  }


  /* ---------- Contrato em modal (site-v2) ----------
     O resumo do contrato fica num modal. "Li e aceito" só libera depois de rolar até o fim.
     Ao aceitar, a caixa c1 é marcada aqui, pelo clique da pessoa; no HTML nenhuma caixa vem marcada. */
  var contratoAceito = false;
  function contrato() {
    var modal = doc.getElementById('modal-contrato');
    var corpo = doc.getElementById('modal-corpo');
    var aceito = doc.getElementById('aceito-contrato');
    var dica = doc.getElementById('modal-dica');
    var c1 = doc.querySelector('input[data-aceite="c1"]');
    if (!modal || !corpo || !aceito || !c1) return;
    var nativo = typeof modal.showModal === 'function';
    var lido = false;

    function liberar() {
      if (lido) return;
      lido = true;
      aceito.setAttribute('aria-disabled', 'false');
      aceito.classList.remove('botao--bloqueado');
      dica.textContent = 'Pronto. Pode aceitar e seguir para o pagamento.';
    }
    function conferirRolagem() {
      if (corpo.scrollTop + corpo.clientHeight >= corpo.scrollHeight - 24) liberar();
    }
    corpo.addEventListener('scroll', conferirRolagem, { passive: true });

    function abrir() {
      if (nativo) { if (!modal.open) modal.showModal(); } else { modal.setAttribute('open', ''); }
      doc.documentElement.classList.add('modal-aberto');
      corpo.scrollTop = 0;
      window.requestAnimationFrame(conferirRolagem);
      evento('AbriuContrato', { variante: varianteAtual });
    }
    function fechar() {
      if (nativo) { if (modal.open) modal.close(); } else { modal.removeAttribute('open'); }
      doc.documentElement.classList.remove('modal-aberto');
    }
    modal.addEventListener('close', function () { doc.documentElement.classList.remove('modal-aberto'); });
    modal.addEventListener('click', function (e) { if (e.target === modal) fechar(); });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-fechar-contrato]'), function (b) { b.addEventListener('click', fechar); });

    aceito.addEventListener('click', function () {
      if (!lido) { dica.textContent = 'Role o resumo até o fim para liberar o botão.'; dica.classList.add('modal__dica--alerta'); return; }
      contratoAceito = true;
      guardar.gravar('cp_contrato', '1');
      c1.checked = true;
      c1.dispatchEvent(new Event('change', { bubbles: true }));
      fechar();
      evento('AceitouContrato', { variante: varianteAtual });
      irPara('aceites');
      var proxima = doc.querySelector('input[data-aceite]:not(:checked)');
      if (proxima) window.setTimeout(function () { proxima.focus({ preventScroll: true }); }, 400);
    });

    /* Marcar a c1 sem ter lido abre o modal primeiro. */
    c1.addEventListener('click', function (e) {
      if (contratoAceito || !c1.checked) return;
      e.preventDefault();
      abrir();
    });

    /* Os botões "Quero meu clone" abrem o contrato antes da compra; depois do aceite, vão direto à compra. */
    doc.addEventListener('click', function (e) {
      var gatilho = e.target.closest('[data-abrir-contrato]');
      if (!gatilho) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (contratoAceito) { irPara('aceites'); return; }
      abrir();
    }, true);
  }

  /* ---------- WhatsApp ---------- */
  function whatsapp() {
    var num = String(CONFIG.whatsapp || '').replace(/\D/g, '');
    if (num.length === 10 || num.length === 11) num = '55' + num; /* número do Brasil escrito sem o 55 */
    Array.prototype.forEach.call(doc.querySelectorAll('[data-whatsapp]'), function (a) {
      if (num.length >= 10) {
        var texto = a.getAttribute('data-whatsapp') || 'Olá! Tenho uma dúvida sobre o Clone Digital.';
        a.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(texto);
        a.target = '_blank';
        a.rel = 'noopener';
      } else {
        a.removeAttribute('href');
        a.classList.add('link-inativo');
      }
    });
  }

  /* ---------- Prévia: mostra em amarelo o que falta em dados.json ---------- */
  function marcarPrevia() {
    if (!CONFIG.previa) return;
    var aviso = doc.createElement('div');
    aviso.className = 'aviso-previa';
    aviso.setAttribute('role', 'status');
    aviso.textContent = 'PRÉVIA · faltam ' + (CONFIG.faltam || []).length + ' dados em dados.json (em amarelo). Esta versão não pode ser publicada.';
    doc.body.insertBefore(aviso, doc.body.firstChild);
    var padrao = /(\[[A-Z][A-Z_]{2,}\]|\[LACUNA[^\]]*\])/;
    var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, null);
    var nos = [];
    while (walker.nextNode()) {
      var n = walker.currentNode;
      if (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA|MARK)$/.test(n.parentNode.nodeName)) continue;
      if (padrao.test(n.nodeValue)) nos.push(n);
    }
    nos.forEach(function (n) {
      var frag = doc.createDocumentFragment();
      n.nodeValue.split(padrao).forEach(function (p, i) {
        if (!p) return;
        if (i % 2) {
          var m = doc.createElement('mark');
          m.className = 'falta';
          m.textContent = p;
          frag.appendChild(m);
        } else {
          frag.appendChild(doc.createTextNode(p));
        }
      });
      n.parentNode.replaceChild(frag, n);
    });
    // Botão cujo link ainda é um marcador: fica marcado e não leva a lugar nenhum.
    Array.prototype.forEach.call(doc.querySelectorAll('a[href^="["]'), function (a) {
      var marcador = a.getAttribute('href');
      a.removeAttribute('href');
      a.removeAttribute('target');
      a.classList.add('link-inativo');
      a.setAttribute('aria-disabled', 'true');
      a.title = 'Falta ' + marcador + ' em dados.json';
      var m = doc.createElement('mark');
      m.className = 'falta';
      m.textContent = marcador;
      a.parentNode.insertBefore(m, a.nextSibling);
    });
  }

  /* ---------- Início ---------- */
  function iniciar() {
    aplicarVariante();
    rastreio();
    cookies();
    whatsapp();
    linksInternos();
    compra();
    contrato();

    var temVideo = montarVideo();
    var temPitch = Number(CONFIG.pitchSegundos) > 0;

    if (!doc.querySelector('[data-depois-do-pitch]')) {
      revelado = true;
    } else if (!temVideo || !temPitch || reveladoValido()) {
      revelar();
    }
    if (window.location.hash.length > 1) irPara(window.location.hash.slice(1));

    var comprar = doc.getElementById('comprar');
    if (comprar && 'IntersectionObserver' in window) {
      new window.IntersectionObserver(function (entradas) {
        comprarVisivel = entradas.some(function (en) { return en.isIntersecting; });
        atualizarBarraFixa();
      }, { threshold: 0.05 }).observe(comprar);
    }
    atualizarBarraFixa();
    marcarPrevia();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
