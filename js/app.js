/* =====================================================================
   Classificação Final · app.js
   Controle principal: sessão, perfil, menu por perfil e navegação.
   ===================================================================== */
(function () {
  'use strict';
  var C = window.CF_CONFIG, ui = window.CF.ui, api = window.CF.api, sb = window.CF.sb, auth = window.CF.auth, esc = ui.esc;
  var raiz = document.getElementById('app');
  var NOMES_PERFIL = { admin: 'Administrador', avaliador: 'Avaliador', empresa: 'Empresa' };

  // Menu de cada perfil: [rota, texto, ícone]
  var esc = ui.esc;
  var MENUS = {
    admin: [['painel', 'Painéis', 'graficos'], ['processos', 'Profiling Empresas', 'processos'], ['escolas', 'Profiling Escolas', 'escola'], ['acompanhamento', 'Acompanhamento', 'acomp'], ['agenda', 'Agenda', 'agenda'], ['cadastros', 'Cadastros', 'cadastros'], ['banco', 'Banco de testes', 'banco'], ['tablets', 'Tablets', 'tablet'], ['config', 'Configurações', 'config']],
    avaliador: [['escolas', 'Profiling Escolas', 'escola'], ['processos', 'Profiling Empresas', 'processos'], ['painel', 'Painéis', 'graficos'], ['agenda', 'Agenda', 'agenda'], ['banco', 'Banco de testes', 'banco']],
    empresa: [['portal', 'Resultados', 'portal'], ['aprovados', 'Jovens aprovados', 'acomp']]
  };

  // 4.32.0 · menu em grupos (Principal · Operação · Sistema) e barra embaixo no celular
  var GRUPOS = [['principal', 'Principal', ['painel', 'processos', 'escolas', 'acompanhamento', 'agenda', 'portal', 'aprovados']], ['operacao', 'Operação', ['cadastros', 'banco', 'tablets']], ['sistema', 'Sistema', ['config']]];
  function grupoDe(r) { var g = GRUPOS.filter(function (x) { return x[2].indexOf(r) >= 0; })[0]; return g ? g[1] : ''; }
  var CURTO = { painel: 'Painéis', processos: 'Empresas', escolas: 'Escolas', acompanhamento: 'Acomp.', cadastros: 'Cadastros', banco: 'Banco', tablets: 'Tablets', config: 'Config.', portal: 'Resultados', aprovados: 'Aprovados', agenda: 'Agenda' };
  function menuHTML(menu) {
    var usados = {}, h = '';
    GRUPOS.forEach(function (g) {
      var its = menu.filter(function (m) { return g[2].indexOf(m[0]) >= 0; }); if (!its.length) return;
      its.forEach(function (m) { usados[m[0]] = 1; });
      h += '<div class="menu-g" data-grupo="' + g[0] + '">' + (menu.length > 4 ? '<span class="menu-gt">' + esc(g[1]) + '</span>' : '') + its.map(linkMenu).join('') + '</div>';
    });
    var resto = menu.filter(function (m) { return !usados[m[0]]; });
    if (resto.length) h += '<div class="menu-g">' + resto.map(linkMenu).join('') + '</div>';
    return h;
  }
  function linkMenu(m) { return '<a href="#/' + m[0] + '" data-rota="' + m[0] + '" title="' + esc(m[1]) + '">' + ui.icone(m[2], 18) + '<span>' + esc(m[1]) + '</span>' + (m[0] === 'tablets' ? '<em class="menu-sel" id="menu-tb-ped" hidden></em>' : '') + '</a>'; }
  function barraHTML(menu) {   // celular: 4 atalhos + Mais (abre o menu completo)
    var pref = ['painel', 'processos', 'escolas', 'tablets', 'portal', 'aprovados', 'acompanhamento', 'banco'], its = [];
    pref.forEach(function (r) { var m = menu.filter(function (x) { return x[0] === r; })[0]; if (m && its.length < 4) its.push(m); });
    menu.forEach(function (m) { if (its.length < 4 && its.indexOf(m) < 0) its.push(m); });
    return '<nav class="barra-cel" aria-label="Atalhos">' + its.map(function (m) { return '<a href="#/' + m[0] + '" data-rota="' + m[0] + '">' + ui.icone(m[2], 21) + '<span>' + esc(CURTO[m[0]] || m[1]) + '</span></a>'; }).join('') +
      (menu.length > its.length ? '<button type="button" id="b-mais">' + ui.icone('menu', 21) + '<span>Mais</span></button>' : '') + '</nav>';
  }
  function ajustarGrupos(raiz) { (raiz || document).querySelectorAll('.menu-g').forEach(function (g) { g.hidden = ![].some.call(g.querySelectorAll('a[data-rota]'), function (a) { return !a.hidden; }); }); }

  var estado = { sessao: null, perfil: null, emRecuperacao: false, carregandoPerfil: null };

  /* ---------- Telas de estado ---------- */
  function telaCarregando(texto) {
    raiz.innerHTML = '<main class="estado"><div class="estado-card card"><div class="girando" aria-hidden="true"></div><p>' + esc(texto || 'Carregando…') + '</p></div></main>';
  }
  function telaMensagem(titulo, texto, comSair) {
    raiz.innerHTML = '<main class="estado"><div class="estado-card card">' +
      ui.logo('gol', '', '').replace(/<img /g, '<img style="width:72px;height:72px" ') +
      '<h1>' + esc(titulo) + '</h1><p>' + esc(texto) + '</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">' +
      '<button type="button" class="btn" id="b-recarregar">Verificar novamente</button>' +
      (comSair ? '<button type="button" class="btn btn-pri" id="b-sair">Sair</button>' : '') +
      '</div></div></main>';
    raiz.querySelector('#b-recarregar').addEventListener('click', function () { abrirSistema(true); });
    var bs = raiz.querySelector('#b-sair'); if (bs) bs.addEventListener('click', sair);
  }

  /* ---------- Estrutura (menu lateral + topo) ---------- */
  // aviso de pedidos de liberação de tablet pendentes no item "Tablets" do menu
  async function avisoPedidos() {
    var el = document.getElementById('menu-tb-ped'); if (!el) return;
    var lk = el.closest('a'), ok = window.CF.perm && window.CF.perm.pode && window.CF.perm.pode('banco_editar');
    if (lk) lk.style.display = ok ? '' : 'none'; if (!ok) return;
    try { var r = await window.CF.sb.from('tablet_pedidos').select('id', { count: 'exact', head: true }).eq('situacao', 'pendente'); var n = r.count || 0; el.hidden = !n; el.textContent = n + (n === 1 ? ' pedido' : ' pedidos'); } catch (e) {}
  }
  setInterval(avisoPedidos, 60000);
  window.CF.avisoPedidos = avisoPedidos;
  function montarShell() {
    var p = estado.perfil;
    if (window.CF.tema.usarPessoa) window.CF.tema.usarPessoa(p.id);
    var menu = (MENUS[p.perfil] || []).filter(function (m) { return m[0] !== 'agenda' || (window.CF_CONFIG || {}).agendaAtiva; });
    raiz.innerHTML =
      '<div class="shell">' +
        '<aside class="lateral" id="lateral" aria-label="Menu">' +
          '<div class="lateral-marca">' + ui.logo('kolping', 'k', 'Kolping Estadual São Paulo') +
          '<div class="lateral-prog">' + ui.logo('gol', '', 'Projeto Gol Jovens Talentos') + '<div><b>' + esc(C.nomeSistema) + '</b><small>' + esc(C.programa) + '</small></div></div></div>' +
          '<nav class="menu">' + menuHTML(menu) + '</nav>' +
          '<div class="lateral-versao"><span>Versão ' + esc(C.versao) + '</span><button type="button" id="b-recolher" class="btn-recolher" title="Recolher ou abrir o menu">« recolher</button></div>' +
        '</aside>' +
        '<div class="principal">' +
          '<header class="topo">' +
            '<div class="topo-esq"><button type="button" class="btn-menu" id="b-menu" aria-label="Abrir menu" aria-expanded="false">' + ui.icone('menu', 20) + '</button>' +
            '<span class="topo-titulo"><small id="topo-grupo"></small><b id="topo-titulo"></b></span></div>' +
            '<div class="topo-dir">' +
              '<span id="conexao"></span>' +
              '<div class="flutuante"><button type="button" class="usuario-btn" id="b-usuario" aria-haspopup="true" aria-expanded="false">' +
                '<span class="avatar" id="u-avatar"></span><span class="usuario-txt"><b id="u-nome"></b><small>' + esc(NOMES_PERFIL[p.perfil] || '') + '</small></span></button>' +
                '<div class="menu-flutuante card oculto" id="m-usuario" role="menu"><a href="#/conta">Minha conta</a><button type="button" id="b-tema2"></button><button type="button" id="b-sair">Sair</button></div>' +
              '</div></div>' +
          '</header>' +
          '<div id="faixa-manut" class="faixa-manut oculto" role="status"></div>' +
          '<main class="conteudo" id="conteudo" tabindex="-1"></main>' +
        '</div>' + barraHTML(menu) +
      '</div>';

    atualizarUsuario();
    atualizarConexao();
    window.CF.online.iniciar(p);
    window.CF.avisos.iniciar(p);
    if (window.CF.acomp) window.CF.acomp.atualizarBadge(p);   // pendências do acompanhamento no menu
    if (window.CF.instalar) window.CF.instalar.colocar(p);
    try { iniciarMonitores(p); } catch (e) { console.warn('monitores', e); }
    if (p.perfil === 'empresa') {   // atividade da empresa: só o administrador enxerga
      var registrar = function () { if (document.hidden || !navigator.onLine) return; try { window.CF.dados.pessoas.registrarAtividade().catch(function () {}); } catch (e) { /* sem registro */ } };
      registrar(); clearInterval(window.__cfAtividade); window.__cfAtividade = setInterval(registrar, 60000);
    }
    if (!window.CF.inatividade) { console.warn('inatividade.js não carregou'); if (window.CF.ui && window.CF.ui.toast) window.CF.ui.toast('Parte do sistema não carregou. Recarregue a página (Ctrl + Shift + R).', 'erro'); }
    else window.CF.inatividade.iniciar(function (porTempo) { sair(porTempo ? { tipo: 'info', texto: 'Por segurança, você saiu do sistema após 1 hora sem uso. Entre novamente.' } : null); });

    var lateral = raiz.querySelector('#lateral'), bMenu = raiz.querySelector('#b-menu');
    function fecharMenu() {
      lateral.classList.remove('aberta'); bMenu.setAttribute('aria-expanded', 'false');
      var f = document.querySelector('.fundo-menu'); if (f) f.remove();
    }
    bMenu.addEventListener('click', function () {
      if (lateral.classList.contains('aberta')) { fecharMenu(); return; }
      lateral.classList.add('aberta'); bMenu.setAttribute('aria-expanded', 'true');
      var f = document.createElement('div'); f.className = 'fundo-menu'; f.addEventListener('click', fecharMenu); document.body.appendChild(f);
    });
    lateral.addEventListener('click', function (e) { if (e.target.closest('a')) fecharMenu(); });
    var bm = raiz.querySelector('#b-mais'); if (bm) bm.addEventListener('click', function () { bMenu.click(); });
    try { document.body.classList.toggle('menu-curto', localStorage.getItem('cf_menu_curto') === '1'); } catch (e) {}
    raiz.querySelector('#b-recolher').addEventListener('click', function () { var c = document.body.classList.toggle('menu-curto'); try { localStorage.setItem('cf_menu_curto', c ? '1' : '0'); } catch (e) {} this.textContent = c ? '»' : '« recolher'; });
    if (document.body.classList.contains('menu-curto')) raiz.querySelector('#b-recolher').textContent = '»';
    // 4.32.4 · menu recolhido abre ao passar o mouse e fecha ao sair (com um pequeno atraso para não piscar)
    var tHover = null;
    lateral.addEventListener('mouseenter', function () { if (!document.body.classList.contains('menu-curto')) return; clearTimeout(tHover); tHover = setTimeout(function () { lateral.classList.add('aberto-hover'); }, 120); });
    lateral.addEventListener('mouseleave', function () { clearTimeout(tHover); tHover = setTimeout(function () { lateral.classList.remove('aberto-hover'); }, 250); });
    lateral.addEventListener('click', function (e) { if (e.target.closest('a[data-rota]')) lateral.classList.remove('aberto-hover'); });

    ligarMenu(raiz.querySelector('#b-usuario'), raiz.querySelector('#m-usuario'));
    raiz.querySelector('#b-tema2').addEventListener('click', function () { window.CF.tema.trocar(); });
    atualizarBotaoTema();
    raiz.querySelector('#b-sair').addEventListener('click', sair);

    navegar();
    // permissões: esconde o que a pessoa não pode usar e, se a tela atual não for permitida, volta para uma que seja
    if (window.CF.perm) window.CF.perm.carregar(p).then(function () { window.CF.perm.aplicarMenu(raiz); ajustarGrupos(raiz); raiz.querySelectorAll('.barra-cel a[data-rota]').forEach(function (a) { a.hidden = !window.CF.perm.rotaPermitida(a.getAttribute('data-rota')); }); if (!window.CF.perm.rotaPermitida(rotaAtual())) navegar(); });
  }

  function atualizarUsuario() {
    var p = estado.perfil; if (!p) return;
    var n = raiz.querySelector('#u-nome');
    if (n) { n.textContent = p.nome || p.email; n.title = p.nome || p.email; }
    window.CF.foto.preencherAvatar(raiz.querySelector('#u-avatar'), p);
    window.CF.online.atualizarMeusDados(p);
  }

  // Menus flutuantes (usuário e tema): abrem no clique e fecham ao clicar em outro lugar
  var menusAbertos = [];
  function ligarMenu(botao, menu) {
    if (!botao || !menu) return;
    botao.addEventListener('click', function (e) {
      e.stopPropagation();
      var abrir = menu.classList.contains('oculto');
      fecharMenus();
      if (abrir) { menu.classList.remove('oculto'); botao.setAttribute('aria-expanded', 'true'); menusAbertos.push([botao, menu]); }
    });
  }
  function fecharMenus() {
    menusAbertos.forEach(function (m) { m[1].classList.add('oculto'); m[0].setAttribute('aria-expanded', 'false'); });
    menusAbertos = [];
  }
  document.addEventListener('click', fecharMenus);

  function atualizarBotaoTema() {   // 4.31.17: ☀️/🌙 no menu do nome · mostra para qual modo vai trocar
    var b = document.getElementById('b-tema2'); if (!b) return;
    var claro = window.CF.tema.escolha() === 'claro';
    b.innerHTML = '<span aria-hidden="true">' + (claro ? '🌙' : '☀️') + '</span> ' + (claro ? 'Modo escuro' : 'Modo claro');
  }
  document.addEventListener('cf-tema', function () { atualizarBotaoTema(); });

  function atualizarConexao() { window.CF.online.desenhar(); }
  window.addEventListener('online', atualizarConexao);
  window.addEventListener('offline', atualizarConexao);

  /* ---------- Navegação ---------- */
  /* Modo manutenção (faixa para todos) e alerta da Saúde do sistema (administrador) */
  function iniciarMonitores(p) {
    clearInterval(window.__cfMonitor);
    async function verificar() {
      if (!navigator.onLine || !estado.perfil) return;
      try {
        var cfg = await window.CF.dados.config.carregar(), m = cfg.manutencao || {}, faixa = document.getElementById('faixa-manut');
        if (faixa) {
          faixa.classList.toggle('oculto', !m.ativo);
          faixa.innerHTML = m.ativo ? '🛠 ' + esc(m.mensagem || 'Sistema em manutenção.') + (m.bloquear && p.perfil !== 'admin' ? ' Os lançamentos ficam guardados no aparelho e serão enviados depois.' : '') : '';
        }
      } catch (e) { /* tenta depois */ }
      if (p.perfil === 'admin') {
        try {
          var sd = await window.CF.dados.saude.carregar(window.CF_CONFIG.versao), u = sd.uso || {};
          var pb = u.banco_bytes / (u.limite_banco_mb * 1048576), pa = u.arquivos_bytes / (u.limite_arquivos_mb * 1048576);
          var alerta = pb >= 0.8 || pa >= 0.8 || sd.erros_novos > 0 || (sd.aparelhos_parados || []).length > 0;
          window.CF.saudeAlerta = alerta;
          var link = document.querySelector('.menu a[data-rota="config"]');
          if (link) { var b = link.querySelector('.alerta-saude'); var motivo = [sd.erros_novos > 0 ? sd.erros_novos + ' erro(s) novo(s)' : '', (sd.aparelhos_parados || []).length ? (sd.aparelhos_parados || []).length + ' aparelho(s) com envio parado' : '', pb >= 0.8 ? 'banco quase cheio' : '', pa >= 0.8 ? 'arquivos quase cheios' : ''].filter(Boolean).join(' · ');
            if (alerta && !b) { b = document.createElement('span'); b.className = 'alerta-saude'; b.textContent = '⚠'; b.setAttribute('role', 'button'); link.appendChild(b);
              b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); location.hash = '#/config/saude'; }); }
            if (b) { b.title = 'Saúde do sistema: ' + (motivo || 'pede atenção') + ' · toque para abrir'; b.setAttribute('aria-label', b.title); }
            if (!alerta && b) b.remove(); }
        } catch (e) { /* sem script 24 ainda */ }
      }
    }
    verificar(); window.__cfMonitor = setInterval(verificar, 120000);
    if (window.CF.offline) { window.CF.offline.recuperar().then(function () { window.CF.offline.registrarAparelho(true); window.CF.offline.enviar(); }); }
    if (window.CF.erros) window.CF.erros.enviarPendentes();
  }
  window.CF.verificarMonitores = function () { if (estado.perfil) iniciarMonitores(estado.perfil); };

  function rotaAtual() {
    var h = window.location.hash || '';
    if (h.indexOf('access_token') >= 0 || h.indexOf('error') >= 0) return null; // retorno de links de e-mail
    var m = h.match(/^#\/([a-z-]+)/);
    return m ? m[1] : null;
  }

  function navegar() {
    document.querySelectorAll('.janela-fundo').forEach(function (f) { f.remove(); });
    if (window.CF.drive) window.CF.drive.definirContexto(null);   // cada tela define a pasta do Drive dos seus downloads
    var p = estado.perfil;
    var conteudo = document.getElementById('conteudo');
    if (!p || !conteudo) return;
    var permitidas = (MENUS[p.perfil] || []).map(function (m) { return m[0]; }).concat(p.perfil === 'empresa' ? [] : ['avaliar'])
      .filter(function (r) { return !window.CF.perm || window.CF.perm.rotaPermitida(r); })
      .concat(['conta']).concat(p.perfil === 'empresa' ? [] : ['envios']);
    var rota = rotaAtual();
    if (!rota || permitidas.indexOf(rota) < 0) {
      rota = permitidas[0];
      history.replaceState(null, '', '#/' + rota);
    }
    raiz.querySelectorAll('.menu a').forEach(function (a) {
      if (a.getAttribute('data-rota') === rota) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var item = (MENUS[p.perfil] || []).filter(function (m) { return m[0] === rota; })[0];
    var tituloTela = item ? item[1] : ({ envios: 'Central de envios', avaliar: 'Avaliar', conta: 'Minha conta' }[rota] || 'Minha conta');
    document.getElementById('topo-titulo').textContent = tituloTela;
    var tg = document.getElementById('topo-grupo'); if (tg) tg.textContent = grupoDe(rota) ? grupoDe(rota) + ' ›' : '';
    raiz.querySelectorAll('.barra-cel a').forEach(function (a) { if (a.getAttribute('data-rota') === rota) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = tituloTela + ' · ' + C.nomeSistema;
    var tela = window.CF.telas[rota];
    // Sem internet, só o Avaliar (turmas baixadas) funciona: as outras telas mostram um aviso em vez de números zerados
    if (!navigator.onLine && ['avaliar', 'painel', 'envios'].indexOf(rota) < 0) {
      conteudo.innerHTML = '<header class="cabecalho"><div><h1>' + esc(tituloTela) + '</h1></div></header>' +
        '<section class="card bloco sem-net"><span class="sem-net-ic" aria-hidden="true">📡</span><h2>Sem internet</h2>' +
        '<p>Esta tela precisa de internet para mostrar os dados. Sem internet, você pode usar o <b>Avaliar</b> nas turmas baixadas neste aparelho: presença, grupos e notas ficam salvos e são enviados quando a conexão voltar.</p>' +
        '<a class="btn btn-pri" href="#/processos">Ir para Profiling Empresas</a></section>';
      var volta = function () { window.removeEventListener('online', volta); if (rotaAtual() === rota) navegar(); };
      window.addEventListener('online', volta);
      conteudo.focus({ preventScroll: true }); window.scrollTo(0, 0);
      return;
    }
    // Cada tela ganha um espaço próprio: se a tela anterior ainda estiver carregando quando o usuário
    // troca de tela, ela termina no espaço dela (já fora da página) e não procura elementos da tela nova.
    var espaco = document.createElement('div');
    espaco.className = 'tela';
    conteudo.innerHTML = '';
    conteudo.appendChild(espaco);
    try {
      tela(espaco, { perfil: p, atualizarUsuario: atualizarUsuario });
    } catch (e) {
      console.error(e);
      espaco.innerHTML = '<div class="aviso aviso-erro">' + ui.icone('alerta', 18) + '<span>Não foi possível abrir esta tela. Recarregue a página.</span></div>';
    }
    conteudo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { if (estado.perfil && !estado.emRecuperacao) navegar(); });

  /* ---------- Sessão e perfil ---------- */
  async function abrirSistema(forcar) {
    if (estado.emRecuperacao) return;
    if (!estado.sessao) { estado.perfil = null; auth.mostrarAcesso(raiz, window.location.hash === '#cadastro' ? 'cadastro' : 'entrar'); return; }
    if (estado.perfil && !forcar) { if (!document.getElementById('conteudo')) montarShell(); return; }
    telaCarregando('Carregando seu acesso…');
    try {
      var perfil = null;
      try { perfil = await api.carregarPerfil(estado.sessao.user.id); if (perfil) localStorage.setItem('cf_perfil_' + perfil.id, JSON.stringify(perfil)); }
      catch (eRede) {
        // sem internet: usa o perfil guardado no último acesso deste aparelho
        var guardado = null; try { guardado = JSON.parse(localStorage.getItem('cf_perfil_' + estado.sessao.user.id) || 'null'); } catch (x) { /* nada */ }
        if (!guardado || navigator.onLine) throw eRede;
        perfil = guardado; perfil.__offline = true;
      }
      if (!perfil) { telaMensagem('Perfil não encontrado', 'Seu cadastro não foi concluído corretamente. Fale com a coordenação.', true); return; }
      estado.perfil = perfil; window.CF.perfilAtual = perfil;
      if (!perfil.ativo) { telaMensagem('Acesso desativado', 'Seu acesso foi desativado. Se acha que é um engano, fale com a coordenação.', true); return; }
      if (!perfil.aprovado) {
        if (window.CF.auth && window.CF.auth.telaAnalise) { window.CF.auth.telaAnalise(raiz, perfil, { sair: sair, recarregar: function () { abrirSistema(true); } }); return; }   // 4.33.3
        telaMensagem('Cadastro aguardando aprovação', 'Olá, ' + (perfil.nome || '') + '! Seu cadastro foi recebido e precisa ser liberado por um administrador. Assim que for aprovado, você poderá entrar normalmente.', true);
        return;
      }
      montarShell(); setTimeout(avisoPedidos, 1500); setTimeout(avisoPedidos, 5000);
    } catch (e) {
      console.error(e);
      telaMensagem('Não foi possível carregar', api.traduzErro(e), true);
    }
  }

  async function sair(mensagem) {
    if (mensagem && mensagem.type) mensagem = null; // clique no botão Sair
    if (window.CF.offline && window.CF.offline.pendentes() > 0) {
      ui.janela({ titulo: 'Ainda há dados para enviar', confirmarDescarte: false,
        corpo: '<p style="margin:0">Há <b>' + window.CF.offline.pendentes() + ' item(ns)</b> salvos neste aparelho que ainda não foram enviados. Para não perder nada, conecte-se à internet e aguarde o envio antes de sair.</p>',
        botoes: [{ texto: 'Entendi', principal: true, aoClicar: function () { window.CF.offline.enviar(); return true; } }] });
      return;
    }
    window.CF.inatividade.parar();
    clearInterval(window.__cfAtividade);
    window.CF.online.parar();
    window.CF.avisos.parar();
    await sb.auth.signOut();
    estado.sessao = null; estado.perfil = null; window.CF.perfilAtual = null;
    history.replaceState(null, '', window.location.pathname);
    auth.mostrarAcesso(raiz, 'entrar', mensagem || null);
  }

  // Conta usada para entrar: 'google' ou null (e-mail e senha)
  window.CF.contaExterna = function () {
    var u = estado.sessao && estado.sessao.user; if (!u) return null;
    var prov = (u.app_metadata && u.app_metadata.provider) || '';
    return prov === 'google' ? prov : null;
  };
  sb.auth.onAuthStateChange(function (evento, sessao) {
    // O Supabase recomenda não aguardar chamadas ao banco dentro deste evento
    setTimeout(function () {
      if (evento === 'PASSWORD_RECOVERY') {
        estado.emRecuperacao = true; estado.sessao = sessao;
        auth.mostrarNovaSenha(raiz, function () {
          estado.emRecuperacao = false;
          history.replaceState(null, '', window.location.pathname);
          abrirSistema(true);
        });
        return;
      }
      if (evento === 'SIGNED_OUT') { estado.sessao = null; estado.perfil = null; window.CF.inatividade.parar(); if (!estado.emRecuperacao && !document.querySelector('.acesso')) auth.mostrarAcesso(raiz, 'entrar'); return; }
      if (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION') {
        var mudouUsuario = !estado.sessao || !sessao || estado.sessao.user.id !== sessao.user.id;
        estado.sessao = sessao;
        if (window.location.hash.indexOf('access_token') >= 0) history.replaceState(null, '', window.location.pathname);
        var esp = window.CF.esperaEntrada;   // efeito "ACESSO LIBERADO" da tela de entrada
        if (esp && evento === 'SIGNED_IN') { window.CF.esperaEntrada = null; esp.then(function () { abrirSistema(mudouUsuario); }); }
        else abrirSistema(mudouUsuario);
        return;
      }
      if (evento === 'TOKEN_REFRESHED' || evento === 'USER_UPDATED') { estado.sessao = sessao; }
    }, 0);
  });

  /* ---------- Aplicativo instalável (service worker) ---------- */
  function avisarAtualizacao(registro) {
    if (document.querySelector('.faixa-atualizar')) return;
    var f = document.createElement('div');
    f.className = 'faixa-atualizar card';
    f.innerHTML = '<span>Versão nova disponível. Ela entra sozinha na próxima troca de tela.</span><button type="button" class="btn btn-pri">Atualizar agora</button>';
    // aplica sozinha na próxima troca de tela (nunca no meio de um formulário aberto)
    window.addEventListener('hashchange', function aplicar() { if (document.querySelector('.janela')) return; window.removeEventListener('hashchange', aplicar); if (registro.waiting) registro.waiting.postMessage('ATUALIZAR'); });
    f.querySelector('button').addEventListener('click', function () {
      if (registro.waiting) registro.waiting.postMessage('ATUALIZAR');
    });
    document.body.appendChild(f);
  }
  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) avisarAtualizacao(reg);
        setInterval(function () { if (navigator.onLine) reg.update().catch(function () {}); }, 5 * 60000);   // procura versão nova a cada 5 minutos
        document.addEventListener('visibilitychange', function () { if (!document.hidden && navigator.onLine) reg.update().catch(function () {}); });
        reg.addEventListener('updatefound', function () {
          var novo = reg.installing;
          if (!novo) return;
          novo.addEventListener('statechange', function () {
            if (novo.state === 'installed' && navigator.serviceWorker.controller) avisarAtualizacao(reg);
          });
        });
      }).catch(function (e) { console.warn('Service worker não registrado:', e); });
      var recarregou = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (recarregou) return; recarregou = true; try { sessionStorage.setItem('cf_atualizado', '1'); } catch (e) {} window.location.reload();
      });
    });
  }

  try { if (sessionStorage.getItem('cf_atualizado')) { sessionStorage.removeItem('cf_atualizado'); setTimeout(function () { if (window.CF.ui && window.CF.ui.toast) window.CF.ui.toast('Sistema atualizado para a versão ' + C.versao + '.', 'ok'); }, 2500); } } catch (e) {}
  telaCarregando('Abrindo o sistema…');
})();
