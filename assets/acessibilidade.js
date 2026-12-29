// Robô Hotmail Superior v2.9 — localiza a verificação humana
// Chamado pelo aplicativo no estado 'captcha-manual'.
// Não clica nada: devolve as coordenadas (CSS px) do bonequinho
// (aria-label Acessibilidade/Accessibility) e do botão
// "Pressione e segure" ao lado dele. O toque real é feito pelo
// MainActivity com web.dispatchTouchEvent(...).
(function () {
  function norm(s) {
    return (s || '').toString().toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function visivel(e) {
    if (!e || !e.getBoundingClientRect) return false;
    var r = e.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    try {
      var w = (e.ownerDocument && e.ownerDocument.defaultView) || window;
      var s = w.getComputedStyle(e);
      return s.display !== 'none' && s.visibility !== 'hidden';
    } catch (err) { return true; }
  }
  function texto(e) {
    var aria = e.getAttribute ? (e.getAttribute('aria-label') || '') : '';
    return norm(aria + ' ' + (e.innerText || e.textContent || e.value || ''));
  }
  function centro(e) {
    var r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function distancia(a, b) {
    var ca = centro(a), cb = centro(b);
    return Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y);
  }

  // Varre documento, shadow roots abertos e iframes de mesma origem.
  function todosElementos() {
    var out = [];
    function varrer(doc) {
      try {
        var els = doc.querySelectorAll('*');
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (e.shadowRoot) varrer(e.shadowRoot);
          if (e.tagName === 'IFRAME') {
            try { if (e.contentDocument) varrer(e.contentDocument); } catch (err) {}
          }
          out.push(e);
        }
      } catch (err) {}
    }
    varrer(document);
    return out;
  }

  function acharAlvos() {
    var els = todosElementos();
    var bonecos = [], segures = [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (!visivel(e)) continue;
      var aria = norm(e.getAttribute ? (e.getAttribute('aria-label') || '') : '');
      var t = texto(e);
      if (aria.indexOf('acessibilidade') >= 0 || aria.indexOf('accessibility') >= 0) {
        bonecos.push(e);
        continue;
      }
      var papel = norm(e.getAttribute ? (e.getAttribute('role') || '') : '');
      if ((e.tagName === 'BUTTON' || papel === 'button')
          && (t.indexOf('pressione e segure') >= 0 || t.indexOf('press and hold') >= 0)) {
        if (t.indexOf('pressione e segure o') >= 0 || t.indexOf('press and hold the') >= 0) continue;
        segures.push(e);
      }
    }
    var melhor = null;
    for (var a = 0; a < bonecos.length; a++) {
      for (var b = 0; b < segures.length; b++) {
        var d = distancia(bonecos[a], segures[b]);
        if (!melhor || d < melhor.d) melhor = { boneco: bonecos[a], segure: segures[b], d: d };
      }
    }
    return melhor;
  }

  try {
    var alvos = acharAlvos();
    if (!alvos) return JSON.stringify({ ok: false, motivo: 'sem-elemento' });
    try { alvos.segure.scrollIntoView({ block: 'center', inline: 'center' }); } catch (err) {}
    var cb = centro(alvos.boneco);
    var cs = centro(alvos.segure);
    return JSON.stringify({
      ok: true,
      boneco: { x: Math.round(cb.x), y: Math.round(cb.y) },
      segure: { x: Math.round(cs.x), y: Math.round(cs.y) }
    });
  } catch (err) {
    return JSON.stringify({ ok: false, motivo: 'erro-js' });
  }
})();
