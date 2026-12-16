/* =====================================================================
   Classificação Final · tema.js
   Tema escuro (padrão) ou claro, escolhido por pessoa no menu do nome.
   ===================================================================== */
(function () {
  'use strict';
  var CHAVE = 'cf_tema2', pessoa = '';
  var midia = null;
  var NOMES = { escuro: 'Modo escuro', claro: 'Modo claro' };

  // 4.31.17: escuro é o padrão; cada pessoa pode trocar para o claro no menu do nome.
  // A escolha fica guardada por pessoa (neste aparelho e na conta, para valer nos outros aparelhos).
  function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function escolha() {
    var v = (pessoa && ler(CHAVE + ':' + pessoa)) || ler(CHAVE);
    return v === 'claro' ? 'claro' : 'escuro';
  }
  function efetivo() { return escolha(); }
  function aplicar() {
    var t = efetivo();
    document.documentElement.setAttribute('data-tema', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'claro' ? '#f5f2f1' : '#141111');
    document.dispatchEvent(new CustomEvent('cf-tema', { detail: { escolha: t, tema: t } }));
  }
  function guardar(t) { try { localStorage.setItem(CHAVE, t); if (pessoa) localStorage.setItem(CHAVE + ':' + pessoa, t); } catch (e) {} }
  function definir(t) {
    t = t === 'claro' ? 'claro' : 'escuro';
    guardar(t); aplicar();
    try { var sb = window.CF && window.CF.sb; if (sb && pessoa) sb.auth.updateUser({ data: { cf_tema: t } }).catch(function () {}); } catch (e) { /* fica só neste aparelho */ }
  }
  function trocar() { definir(escolha() === 'claro' ? 'escuro' : 'claro'); }
  // chamado depois do login: usa a escolha desta pessoa (a da conta vale mais que a do aparelho)
  function usarPessoa(id) {
    pessoa = id || ''; aplicar();
    try {
      var sb = window.CF && window.CF.sb; if (!sb || !pessoa) return;
      sb.auth.getUser().then(function (r) {
        var t = r && r.data && r.data.user && r.data.user.user_metadata && r.data.user.user_metadata.cf_tema;
        if ((t === 'claro' || t === 'escuro') && t !== escolha()) { guardar(t); aplicar(); }
      }).catch(function () {});
    } catch (e) {}
  }
  aplicar();

  window.CF = window.CF || {};
  window.CF.tema = { escolha: escolha, efetivo: efetivo, definir: definir, trocar: trocar, usarPessoa: usarPessoa, aplicar: aplicar, NOMES: NOMES };
})();

/* iPhone com o app instalado: em alguns aparelhos a margem da barra de cima (relógio e bateria) vem zerada.
   Mede e, se precisar, usa a altura padrão da barra para o topo do sistema não ficar por baixo dela. */
(function () {
  function ajustar() {
    try {
      var ios = /iphone|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var app = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
      if (!ios || !app || !document.body) return;
      var t = document.createElement('div');
      t.style.cssText = 'position:fixed;top:0;left:0;height:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
      document.body.appendChild(t);
      var medido = parseFloat(getComputedStyle(t).paddingTop) || 0; t.remove();
      if (medido > 0) { document.documentElement.style.removeProperty('--seguro-topo'); return; }
      var deitado = window.innerWidth > window.innerHeight;
      var alto = Math.max(screen.width, screen.height) >= 812;
      document.documentElement.style.setProperty('--seguro-topo', deitado ? '0px' : (alto ? '50px' : '20px'));
    } catch (e) { /* mantém o padrão */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajustar); else ajustar();
  window.addEventListener('orientationchange', function () { setTimeout(ajustar, 300); });
  window.addEventListener('resize', ajustar);
})();
