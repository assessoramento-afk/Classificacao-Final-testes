/* =====================================================================
   Classificação Final · ui.js
   Funções de interface usadas por todo o sistema.
   ===================================================================== */
(function () {
  'use strict';
  window.CF = window.CF || {};

  // Escapa texto antes de colocar em HTML (evita injeção de código)
  function esc(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var ICONES = {
    painel: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    processos: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    escola: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    cadastros: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    banco: '<path d="M3 9.5 12 4l9 5.5"/><path d="M4.5 10v8M9 10v8M15 10v8M19.5 10v8"/><path d="M3 20h18"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    graficos: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    tablet: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    acomp: '<path d="M3 17l5-5 4 4 8-8"/><path d="M15 8h5v5"/>',
    portal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 20V9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    olhoFechado: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    nuvem: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/><path d="M9 13l2 2 4-4"/>',
    nuvemOff: '<path d="M3 3l18 18"/><path d="M8.5 8.2A5 5 0 0 0 7 18h10M19.5 16.8A4 4 0 0 0 18 10a6 6 0 0 0-8-5.4"/>',
    alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    avaliar: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 12l2 2 4-4"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    ok: '<circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/>',
    pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cadeado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    impressora: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 14h10v6H7z"/>',
    papel: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h5M9.5 16h5"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    disquete: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    pasta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'
};
  function icone(nome, tam, cor) {
    return '<svg width="' + (tam || 18) + '" height="' + (tam || 18) + '" viewBox="0 0 24 24" fill="none" stroke="' + (cor || 'currentColor') +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[nome] || '') + '</svg>';
  }

  // Aviso rápido no canto da tela
  function toast(mensagem, tipo) {
    var area = document.querySelector('.toasts');
    if (!area) { area = document.createElement('div'); area.className = 'toasts'; area.setAttribute('role', 'status'); document.body.appendChild(area); }
    var t = document.createElement('div');
    t.className = 'toast' + (tipo ? ' toast-' + tipo : '');
    t.textContent = mensagem;
    area.appendChild(t);
    setTimeout(function () { t.remove(); }, 4500);
  }

  /* Janela (modal)
     - NÃO fecha ao clicar fora.
     - Fecha só pelo "×" ou pelo botão Cancelar/Fechar.
     - Se houver dados preenchidos, pergunta antes de descartar. */
  function janela(opcoes) {
    var fundo = document.createElement('div');
    fundo.className = 'janela-fundo';
    var id = 'j' + Date.now();
    fundo.innerHTML =
      '<div class="janela card" role="dialog" aria-modal="true" aria-labelledby="' + id + '"' + (opcoes.largura ? ' style="max-width:' + opcoes.largura + 'px;width:calc(100% - 24px)"' : '') + '>' +
        '<div class="janela-cab"><h2 id="' + id + '">' + esc(opcoes.titulo) + '</h2>' +
        '<button type="button" class="janela-x" aria-label="Fechar">×</button></div>' +
        '<div class="janela-corpo">' + (opcoes.corpo || '') + '</div>' +
        '<div class="janela-pe"></div>' +
      '</div>';
    var pe = fundo.querySelector('.janela-pe');
    var sujo = false;
    fundo.querySelector('.janela-corpo').addEventListener('input', function () { sujo = true; });

    function fechar(forcar) {
      if (!forcar && sujo && opcoes.confirmarDescarte !== false) {
        confirmar('Descartar as alterações?', 'Os dados preenchidos ainda não foram salvos e serão perdidos.', 'Descartar', 'Continuar editando')
          .then(function (sim) { if (sim) { fundo.remove(); if (opcoes.aoFechar) opcoes.aoFechar(); } });
        return;
      }
      fundo.remove();
      if (opcoes.aoFechar) opcoes.aoFechar();
    }
    fundo.querySelector('.janela-x').addEventListener('click', function () { fechar(false); });
    fundo.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); fechar(false); } });

    (opcoes.botoes || [{ texto: 'Fechar', acao: 'fechar' }]).forEach(function (b) {
      var bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'btn' + (b.tipo ? ' btn-' + b.tipo : (b.principal ? ' btn-pri' : ''));   // 4.31.17: tipo ok (verde) · perigo (vermelho) · alerta (amarelo)
      bt.textContent = b.texto;
      bt.addEventListener('click', function () {
        if (b.acao === 'fechar') { fechar(false); return; }
        if (b.aoClicar) {
          Promise.resolve(b.aoClicar(fundo)).then(function (ok) { if (ok !== false) fechar(true); });
        }
      });
      pe.appendChild(bt);
    });

    document.body.appendChild(fundo);
    var foco = fundo.querySelector('input, select, textarea, button.janela-x');
    if (foco) foco.focus();
    return { elemento: fundo, fechar: fechar };
  }

  // Pergunta de confirmação (também não fecha ao clicar fora)
  function confirmar(titulo, mensagem, textoSim, textoNao) {
    return new Promise(function (resolver) {
      var fundo = document.createElement('div');
      fundo.className = 'janela-fundo';
      fundo.style.zIndex = '60';
      fundo.innerHTML =
        '<div class="janela card" role="alertdialog" aria-modal="true" style="max-width:420px">' +
          '<div class="janela-corpo"><h2 style="font-size:18px">' + esc(titulo) + '</h2><p style="margin:0;color:var(--texto-2);white-space:pre-line">' + esc(mensagem) + '</p></div>' +
          '<div class="janela-pe"><button type="button" class="btn" data-r="sim">' + esc(textoSim || 'Sim') + '</button>' +
          '<button type="button" class="btn btn-pri" data-r="nao">' + esc(textoNao || 'Cancelar') + '</button></div>' +
        '</div>';
      fundo.addEventListener('click', function (e) {
        var r = e.target.getAttribute && e.target.getAttribute('data-r');
        if (!r) return;
        fundo.remove();
        resolver(r === 'sim');
      });
      document.body.appendChild(fundo);
      fundo.querySelector('[data-r="nao"]').focus();
    });
  }

  // Liga o botão de mostrar/ocultar senha
  function ligarVerSenha(raiz) {
    raiz.querySelectorAll('.senha-ver').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = b.parentElement.querySelector('input');
        var mostrar = inp.type === 'password';
        inp.type = mostrar ? 'text' : 'password';
        b.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
        b.innerHTML = icone(mostrar ? 'olhoFechado' : 'olho', 18);
      });
    });
  }

  function campoSenha(id, rotulo, autocomplete) {
    return '<label class="campo" for="' + id + '"><span>' + esc(rotulo) + ' <span class="obrig">*</span></span>' +
      '<div class="senha-wrap"><input class="entrada" id="' + id + '" type="password" required autocomplete="' + autocomplete + '">' +
      '<button type="button" class="senha-ver" aria-label="Mostrar senha">' + icone('olho', 18) + '</button></div></label>';
  }

  function iniciais(nome) {
    var p = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    return ((p[0][0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  }

  // Logo nas duas versões; o tema mostra a correta (classes so-escuro / so-claro)
  function logo(nome, classe, alt) {
    return '<img class="' + classe + ' so-escuro" src="assets/img/' + nome + '_dark.png" alt="' + esc(alt) + '">' +
           '<img class="' + classe + ' so-claro" src="assets/img/' + nome + '_light.png" alt="' + esc(alt) + '">';
  }

  // Selo pequeno (pill). tipo: 'neu' | 'ok' | 'off' | 'aviso'
  function pill(texto, tipo) { return '<span class="pill pill-' + (tipo || 'neu') + '">' + esc(texto) + '</span>'; }

  // Texto sem acentos e em minúsculas (para buscas)
  function normalizar(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }

  // CNPJ: só números, formatação e verificação dos dígitos
  function soNumeros(t) { return String(t || '').replace(/\D/g, ''); }
  function formatarCNPJ(t) {
    var n = soNumeros(t).slice(0, 14);
    return n.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
            .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  }
  function cnpjValido(t) {
    var n = soNumeros(t);
    if (n.length !== 14 || /^(\d)\1+$/.test(n)) return false;
    function dv(base) {
      var pesos = base.length === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
      var soma = base.split('').reduce(function (s, d, i) { return s + parseInt(d, 10) * pesos[i]; }, 0);
      var r = soma % 11; return r < 2 ? 0 : 11 - r;
    }
    var d1 = dv(n.slice(0, 12)), d2 = dv(n.slice(0, 12) + d1);
    return n.slice(12) === String(d1) + String(d2);
  }
  function formatarTelefone(t) {
    var n = soNumeros(t).slice(0, 11);
    if (n.length <= 10) return n.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
    return n.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
  }

  // Bloqueia o botão enquanto a operação acontece (evita clique duplo)
  async function executar(botao, textoOcupado, fn) {
    var original = botao ? botao.textContent : '';
    if (botao) { botao.disabled = true; botao.textContent = textoOcupado || 'Aguarde…'; }
    try { return await fn(); }
    finally { if (botao) { botao.disabled = false; botao.textContent = original; } }
  }

  /* Tudo o que é digitado fica em MAIÚSCULAS (menos e-mail, senha, busca,
     números e campos marcados com data-normal, como o texto do agradecimento) */
  function deveMaiusculo(el) {
    if (!el || !el.classList || !el.classList.contains('entrada') || el.hasAttribute('data-normal')) return false;
    // senhas nunca (mesmo com "mostrar senha", que troca o tipo para texto)
    if (/senha|password/i.test(el.id + ' ' + (el.getAttribute('autocomplete') || '') + ' ' + (el.getAttribute('name') || ''))) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    return t === 'text' || t === 'tel';
  }
  var compondo = false;
  document.addEventListener('compositionstart', function () { compondo = true; }, true);
  document.addEventListener('compositionend', function (e) { compondo = false; maiusculo(e.target); }, true);
  function maiusculo(el) {
    if (!deveMaiusculo(el)) return;
    var v = el.value, m = v.toLocaleUpperCase('pt-BR');
    if (v === m) return;
    var i = el.selectionStart, f = el.selectionEnd;
    el.value = m;
    try { el.setSelectionRange(i, f); } catch (e) { /* alguns tipos não aceitam */ }
  }
  document.addEventListener('input', function (e) { if (!compondo) maiusculo(e.target); }, true);
  // Escrita normal para mostrar nomes de empresa, cidade e contato (os dados continuam salvos como estão)
  var SIGLAS = { SP: 1, RJ: 1, MG: 1, PR: 1, SC: 1, RS: 1, BA: 1, GO: 1, DF: 1, ES: 1, CK: 1, CKS: 1, EE: 1, EMEF: 1, ETEC: 1, CNPJ: 1, CPF: 1, ME: 1, EPP: 1, EIRELI: 1, 'S/A': 1, SA: 1, TI: 1, RH: 1, CEP: 1, ONG: 1, 'S.A.': 1, II: 1, III: 1, IV: 1 };
  var MINUS = { de: 1, da: 1, do: 1, das: 1, dos: 1, e: 1, em: 1, a: 1, o: 1, para: 1, com: 1 };
  function titulo(t) {
    if (t == null) return t;
    var txt = String(t);
    if (txt !== txt.toLocaleUpperCase('pt-BR')) return txt;   // já tem minúsculas: respeita como foi digitado
    return txt.toLocaleLowerCase('pt-BR').replace(/[^\s·/,()-]+/g, function (w, i) {
      var up = w.toLocaleUpperCase('pt-BR');
      if (SIGLAS[up]) return up === 'SA' ? 'S.A.' : up;
      if (i > 0 && MINUS[w]) return w;
      if (w === 'ltda' || w === 'ltda.') return 'Ltda';
      return w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1);
    });
  }
  function maiusculas(t) { return t == null ? t : String(t).toLocaleUpperCase('pt-BR'); }


  /* 4.31.9 · cards em todo o sistema + seletor Cards | Lista */
  var CV_IC = { pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    lista: '<path d="M4 7h16M4 12h16M4 17h10"/>', relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    local: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>', fone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>' };
  function visao(chave, padrao) { try { return localStorage.getItem('cf_vis_' + chave) || padrao || 'cards'; } catch (e) { return padrao || 'cards'; } }
  // coloca o seletor no título da tela e liga o modo (cards ou lista) em tudo o que estiver dentro de raiz
  function seletorVisao(raiz, chave, padrao) {
    if (!raiz) return;
    var m = visao(chave, padrao); raiz.setAttribute('data-vis', m); raiz.setAttribute('data-vis-chave', chave);
    var cab = raiz.querySelector('header.cabecalho') || raiz.querySelector('.pt-topo'); if (!cab) return;
    var vs = cab.querySelector('.cv-vs');
    if (!vs) {
      vs = document.createElement('div'); vs.className = 'cv-vs'; vs.setAttribute('role', 'group'); vs.setAttribute('aria-label', 'Modo de exibição');
      vs.innerHTML = '<button type="button" data-vis="cards"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Cards</button>' +
        '<button type="button" data-vis="lista"><svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>Lista</button>';
      var bt = [].filter.call(cab.children, function (x) { return x.matches('.botoes-topo, .btn, button, a.btn'); })[0]; if (bt) { cab.insertBefore(vs, bt); vs.classList.add('cv-vs-antes'); } else cab.appendChild(vs);
      vs.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-vis]'); if (!b) return; var nv = b.getAttribute('data-vis'), ch = raiz.getAttribute('data-vis-chave');
        try { localStorage.setItem('cf_vis_' + ch, nv); } catch (e) {}
        raiz.setAttribute('data-vis', nv); vs.querySelectorAll('[data-vis]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-vis') === nv); x.setAttribute('aria-pressed', x.getAttribute('data-vis') === nv); });
      });
    }
    vs.querySelectorAll('[data-vis]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-vis') === m); x.setAttribute('aria-pressed', x.getAttribute('data-vis') === m); });
  }
  // um card no padrão das etiquetas. o = { cor, lead (html), kicker, titulo, sub, selo: [rótulo, valor, classe], pills (html), extra (html), corpo: [[ícone, rótulo, valor-html]], acoes (html dos botões), attrs }
  function card(o) {
    var lead = o.lead != null ? o.lead : '<img src="assets/img/gol_dark.png" alt="">';
    var selo = o.selo ? '<span class="tb3-selo cv-selo ' + (o.selo[2] || '') + '"><small>' + esc(o.selo[0]) + '</small><i>' + o.selo[1] + '</i></span>' : '';
    var corpo = (o.corpo || []).filter(Boolean).map(function (x) { return '<li' + (x[3] ? ' class="' + x[3] + '"' : '') + '><svg viewBox="0 0 24 24">' + (CV_IC[x[0]] || CV_IC.lista) + '</svg><div><em>' + esc(x[1]) + '</em><b class="e3-b">' + (x[2] == null || x[2] === '' ? '—' : x[2]) + '</b></div></li>'; }).join('');
    return '<article class="tb-c3 cv" style="--c:' + (o.cor || '#8a8486') + '"' + (o.attrs || '') + '><div class="tb3-cab">' + lead + '<div class="tb3-t">' + (o.kicker ? '<small class="e3-k">' + o.kicker + '</small>' : '') + '<b>' + o.titulo + '</b>' + (o.sub ? '<small class="cv-sub">' + o.sub + '</small>' : '') + '</div>' + selo + '</div>' +
      (o.pills ? '<div class="tb3-st cv-st">' + o.pills + '</div>' : '') + (o.extra || '') +
      (corpo ? '<div class="tb3-cor"><ul>' + corpo + '</ul></div>' : '') + (o.acoes ? '<div class="tb-ft tb3-ft cv-ac">' + o.acoes + '</div>' : '') + '</article>';
  }
  // 4.31.17 · nota de 1 a 5 em bolinhas (o número continua ao lado)
  function bolinhas(v) {
    var k = v == null ? 0 : Math.max(0, Math.min(5, Math.round(Number(v))));
    return '<span class="bol" aria-label="Nota ' + (v == null ? '—' : Number(v).toFixed(1).replace('.', ',')) + ' de 5">' + [1, 2, 3, 4, 5].map(function (i) { return '<i' + (i <= k ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
  }
  // 4.32.1 · cartões de resumo no topo das telas (mesmo padrão dos Painéis): [cor, ícone, número, texto, detalhe]
  function resumo(lista) {
    return '<div class="pn2-kp rs-kp">' + lista.map(function (k) { return '<div class="card pn2-k"><span class="pn2-ki" style="background:' + k[0] + '">' + k[1] + '</span><div><b>' + esc(String(k[2])) + '</b><span>' + esc(k[3]) + '</span>' + (k[4] ? '<small class="pn2-c">' + esc(k[4]) + '</small>' : '') + '</div></div>'; }).join('') + '</div>';
  }
  function grade(cards) { return '<div class="tb-gr2 cv-grade">' + cards.join('') + '</div>'; }
  function avatarIni(nome, cor) { return '<span class="cv-av"' + (cor ? ' style="border-color:' + cor + '"' : '') + '>' + esc(iniciais(nome || '?')) + '</span>'; }

  window.CF.ui = { resumo: resumo, bolinhas: bolinhas, visao: visao, seletorVisao: seletorVisao, card: card, grade: grade, avatarIni: avatarIni, maiusculas: maiusculas, titulo: titulo, pill: pill, normalizar: normalizar, soNumeros: soNumeros, formatarCNPJ: formatarCNPJ, cnpjValido: cnpjValido,
    formatarTelefone: formatarTelefone, executar: executar, logo: logo, esc: esc, icone: icone, toast: toast, janela: janela, confirmar: confirmar, ligarVerSenha: ligarVerSenha, campoSenha: campoSenha, iniciais: iniciais };
})();
