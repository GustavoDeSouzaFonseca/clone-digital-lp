/* Especial 2027: até a virada mostra o prazo; depois, troca preço, parcelas, contas e link de pagamento. */
(function () {
  var V = {"data": "2027-01-01T00:00:00-03:00", "textos": {"R$ 3.700": "R$ 4.700", "R$ 694,14": "R$ 881,75", "R$ 4.164,84": "R$ 5.290,50", "R$ 464,84": "R$ 590,50", "https://pay.kiwify.com.br/MHbm3cs?split=1": "https://pay.kiwify.com.br/aNhitQu?split=1", "R$ 5.752": "R$ 6.752", "R$ 7.168": "R$ 8.168"}, "barra": "19%"};
  var fim = Date.parse(V.data), d = document;
  function troca(s) { for (var a in V.textos) s = s.split(a).join(V.textos[a]); return s; }
  if (Date.now() >= fim) {
    d.querySelectorAll('[data-especial]').forEach(function (e) { e.remove(); });
    var w = d.createTreeWalker(d.documentElement, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var t = troca(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    var b = d.querySelector('.ano__linha--sim .ano__barra');
    if (b) b.style.setProperty('--w', V.barra);
    return;
  }
  var c = d.querySelector('[data-contagem]');
  function dois(x) { return (x < 10 ? '0' : '') + x; }
  function passo() {
    var s = Math.floor((fim - Date.now()) / 1000);
    if (s <= 0) {
      // Quem já está com o contrato aberto termina a compra no preço que viu.
      if (!d.querySelector('dialog[open]')) location.reload();
      return;
    }
    if (c) {
      var dias = Math.floor(s / 86400);
      c.textContent = 'Sobe em ' + (dias ? dias + (dias > 1 ? ' dias e ' : ' dia e ') : '') + dois(Math.floor(s / 3600) % 24) + 'h ' + dois(Math.floor(s / 60) % 60) + 'min ' + dois(s % 60) + 's';
    }
  }
  passo(); setInterval(passo, 1000);
})();
