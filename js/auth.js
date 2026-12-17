/* =====================================================================
   Classificação Final · auth.js
   Telas de acesso: entrar, criar cadastro, esqueci a senha e nova senha.
   ===================================================================== */
(function () {
  'use strict';
  var C = window.CF_CONFIG, ui = window.CF.ui, api = window.CF.api, sb = window.CF.sb, esc = ui.esc;

  // 4.33.3 · tela dividida: marca e cofre à esquerda, cartão de acesso à direita
  function rodape() {
    return '<p class="acesso-rodape">Kolping Estadual de São Paulo · versão ' + esc(C.versao) + ' · <span class="idioma-troca" translate="no"><button type="button" data-idioma="pt"' + (window.CF.idioma.atual() === 'pt' ? ' class="ativo"' : '') + '>PT</button> | <button type="button" data-idioma="en"' + (window.CF.idioma.atual() === 'en' ? ' class="ativo"' : '') + '>EN</button></span></p>';
  }
  function moldura(conteudoCartao) {
    var nome = esc(C.nomeSistema).replace(/(\S+)$/, '<span>$1</span>');
    return '<main class="acesso ac2">' +
      '<aside class="ac2-l"><div class="ac2-logos"><img class="k" src="assets/img/kolping_dark.png" alt="Kolping Estadual São Paulo"><span class="div" aria-hidden="true"></span><img class="g" src="assets/img/gol_dark.png" alt="Projeto Gol Jovens Talentos"></div>' +
        '<div class="ac2-hero">' + leitorHTML() + '<h1>' + nome + '</h1><p>' + esc(C.programa) + '</p></div></aside>' +
      '<div class="ac2-r"><section class="acesso-card ac2-card">' + conteudoCartao + '</section>' + rodape() + '</div></main>';
  }
  function cabCartao(titulo, sub) { return '<div class="ac2-cab"><h2>' + esc(titulo) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>'; }

  /* ---------- Leitor "cofre digital" da entrada (anéis + logo do Projeto Gol) ---------- */
  function leitorHTML() {
    return '<div class="lt" id="lt" aria-live="polite"><div class="lt-laser"></div>' +
      '<svg class="lt-hud" viewBox="0 0 210 210" aria-hidden="true">' +
        '<g class="lt-anel lt-r1"><circle cx="105" cy="105" r="100" fill="none" stroke="#f4f1ef" stroke-width="3" stroke-dasharray="40 14" opacity=".95"/></g>' +
        '<g class="lt-anel lt-r2"><circle cx="105" cy="105" r="86" fill="none" stroke="#ee7330" stroke-width="2" stroke-dasharray="6 8" opacity=".85"/></g>' +
        '<g class="lt-anel lt-r3"><circle cx="105" cy="105" r="72" fill="none" stroke="#ffd2b3" stroke-width="5" stroke-dasharray="90 40" opacity=".85"/></g>' +
        '<circle class="lt-centro" cx="105" cy="105" r="58" fill="#141212" stroke="#f4f1ef" stroke-width="2"/>' +
        '<image href="assets/img/gol_dark.png" x="53" y="52" width="104" height="106"/></svg>' +
      '<div class="lt-let" id="lt-let">ACESSO RESTRITO</div></div>';
  }
  var ltTimer = null;
  function leitor(estado, texto) {   // estado: '' | 'lendo' | 'ok' | 'erro'
    var lt = document.getElementById('lt'); if (!lt) return;
    clearInterval(ltTimer);
    lt.className = 'lt' + (estado ? ' ' + estado : '');
    var letr = document.getElementById('lt-let');
    if (estado === 'lendo') { var pc = 0; letr.textContent = 'VERIFICANDO… 0%'; ltTimer = setInterval(function () { pc = Math.min(95, pc + 10); letr.textContent = 'VERIFICANDO… ' + pc + '%'; }, 90); }
    else letr.textContent = texto || 'ACESSO RESTRITO';
  }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function aviso(tipo, texto) {
    return '<div class="aviso aviso-' + tipo + '" role="' + (tipo === 'erro' ? 'alert' : 'status') + '">' +
      ui.icone(tipo === 'ok' ? 'ok' : 'alerta', 18) + '<span>' + esc(texto) + '</span></div>';
  }

  function emailValido(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

  // Bloqueia o botão enquanto a operação acontece (evita cliques duplos)
  async function executar(botao, textoOcupado, fn) {
    var original = botao.textContent;
    botao.disabled = true; botao.textContent = textoOcupado;
    try { return await fn(); }
    finally { botao.disabled = false; botao.textContent = original; }
  }

  /* ---------- Tela principal de acesso ---------- */
  function mostrarAcesso(raiz, aba, mensagem) {
    aba = aba || 'entrar';
    var CAB = { entrar: ['Bem-vindo(a)', 'Entre com sua conta para continuar'], cadastro: ['Criar cadastro', 'Quem é você?'], esqueci: ['Esqueci minha senha', 'Vamos enviar um link para criar uma nova senha'] };
    raiz.innerHTML = moldura(cabCartao(CAB[aba][0], CAB[aba][1]) +
        (aba === 'entrar' ? '<div class="segmentos" role="tablist" aria-label="Acesso">' +
          '<button type="button" role="tab" data-aba="entrar" aria-selected="true">Entrar</button>' +
          '<button type="button" role="tab" data-aba="cadastro" aria-selected="false">Criar cadastro</button>' +
        '</div>' : '') +
        '<div id="area-msg">' + (mensagem ? aviso(mensagem.tipo, mensagem.texto) : '') + '</div>' +
        '<div id="area-form"></div>');

    raiz.querySelectorAll('[data-aba]').forEach(function (b) {
      b.addEventListener('click', function () { mostrarAcesso(raiz, b.getAttribute('data-aba')); });
    });
    if (aba === 'cadastro') formCadastro(raiz); else if (aba === 'esqueci') formEsqueci(raiz); else formEntrar(raiz);
  }

  /* ---------- Entrar com Google ---------- */
  var LOGO_G = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  function botoesContas() {
    if (!C.loginGoogle) return '';
    return '<div class="sso">' +
      (C.loginGoogle ? '<button type="button" class="btn btn-bloco" data-sso="google">' + LOGO_G + ' Entrar com Google <small>@kolpingsp.org</small></button>' : '') +
      '</div><div class="sso-ou">ou com e-mail e senha</div>';
  }
  async function entrarCom(provedor, botao) {
    if (!navigator.onLine) { ui.toast('Para entrar com Google é preciso internet.', 'erro'); return; }
    if (botao) { botao.disabled = true; }
    var op = { redirectTo: window.location.origin + window.location.pathname };
    if (provedor === 'google') op.queryParams = { hd: 'kolpingsp.org', prompt: 'select_account' };
    var r = await sb.auth.signInWithOAuth({ provider: provedor, options: op });   // vai para a página do Google e volta já conectado
    if (r.error) { if (botao) botao.disabled = false; ui.toast(api.traduzErro(r.error), 'erro'); }
  }
  function ligarContas(area) { area.querySelectorAll('[data-sso]').forEach(function (b) { b.addEventListener('click', function () { entrarCom(b.getAttribute('data-sso'), b); }); }); }

  function msg(raiz, tipo, texto) { raiz.querySelector('#area-msg').innerHTML = texto ? aviso(tipo, texto) : ''; }

  function formEntrar(raiz) {
    var area = raiz.querySelector('#area-form');
    area.innerHTML = botoesContas() +
      '<form class="form" novalidate>' +
        '<label class="campo" for="e-email"><span>E-mail <span class="obrig">*</span></span>' +
        '<input class="entrada" id="e-email" type="email" required autocomplete="email" inputmode="email"></label>' +
        ui.campoSenha('e-senha', 'Senha', 'current-password') +
        '<button type="submit" class="btn btn-pri btn-bloco">Entrar</button>' +
        '<button type="button" class="btn-link" id="ir-esqueci">Esqueci minha senha</button>' +
      '</form>';
    ui.ligarVerSenha(area); ligarContas(area);
    area.querySelector('#ir-esqueci').addEventListener('click', function () { mostrarAcesso(raiz, 'esqueci'); });
    area.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var email = area.querySelector('#e-email').value.trim().toLowerCase();
      var senha = area.querySelector('#e-senha').value;
      if (!emailValido(email) || !senha) { msg(raiz, 'erro', 'Preencha o e-mail e a senha.'); return; }
      msg(raiz, '', '');
      await executar(ev.submitter || area.querySelector('[type=submit]'), 'Entrando…', async function () {
        leitor('lendo');
        var liberar; window.CF.esperaEntrada = new Promise(function (r) { liberar = r; });   // o app.js espera o "ACESSO LIBERADO" antes de abrir
        var t0 = Date.now(), r = await sb.auth.signInWithPassword({ email: email, password: senha });
        await espera(Math.max(0, 1000 - (Date.now() - t0)));   // a conferência mostra pelo menos 1 s
        if (!r.error && window.CF.offline) window.CF.offline.guardarChave(email, senha);
        if (r.error) {
          window.CF.esperaEntrada = null; liberar();
          leitor('erro', /invalid|credenciais|incorret/i.test(String(r.error.message)) ? 'E-MAIL OU SENHA INCORRETOS' : 'NÃO FOI POSSÍVEL ENTRAR');
          msg(raiz, 'erro', api.traduzErro(r.error));
          setTimeout(function () { leitor(''); }, 2200);
          return;
        }
        leitor('ok', 'ACESSO LIBERADO');
        await espera(900); liberar();   // se deu certo, o app.js recebe o evento de login e abre o sistema
      });
    });
  }

  /* ---------- 4.33.3 · Criar cadastro: equipe Kolping ou empresa parceira ---------- */
  var FUNCOES = ['Avaliador(a)', 'Coordenação', 'Técnico(a) de Projetos', 'Administrativo'];
  var CARGOS = ['RH', 'Gestor(a) da vaga', 'Diretoria', 'Outro'];
  var IC_EQ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11"/></svg>';
  var IC_EMP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>';
  var IC_INFO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  function opcoes(lista) { return '<option value="">Escolha…</option>' + lista.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); }
  function campo(id, rot, html) { return '<label class="campo" for="' + id + '"><span>' + rot + ' <span class="obrig">*</span></span>' + html + '</label>'; }
  function mascaraTel(inp) { inp.addEventListener('input', function () { var d = ui.soNumeros(inp.value).slice(0, 11); inp.value = d.length > 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d; }); }
  function mascaraCNPJ(inp) { inp.addEventListener('input', function () { var d = ui.soNumeros(inp.value).slice(0, 14); inp.value = d.length === 14 ? ui.formatarCNPJ(d) : d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2'); }); }
  function camposTipo(tipo, v) {
    v = v || {};
    var sel = function (lista, atual) { return opcoes(lista).replace('<option>' + esc(atual || '') + '</option>', '<option selected>' + esc(atual || '') + '</option>'); };
    return '<div class="ac2-g2">' + campo('c-nome', 'Nome completo', '<input class="entrada" id="c-nome" type="text" autocomplete="name" maxlength="120" value="' + esc(v.nome || '') + '">') +
        campo('c-cel', 'Celular / WhatsApp', '<input class="entrada" id="c-cel" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(11) 90000-0000" value="' + esc(v.celular || '') + '">') + '</div>' +
      (tipo === 'empresa'
        ? '<div class="ac2-g2">' + campo('c-email', 'E-mail corporativo', '<input class="entrada" id="c-email" type="email" autocomplete="email" inputmode="email" placeholder="nome@empresa.com.br">') +
            campo('c-cargo', 'Cargo', '<select class="entrada" id="c-cargo">' + sel(CARGOS, v.cargo) + '</select>') + '</div>' +
          '<div class="ac2-g2">' + campo('c-emp', 'Empresa', '<input class="entrada" id="c-emp" type="text" maxlength="120" placeholder="Nome da empresa" value="' + esc(v.empresa || '') + '">') +
            campo('c-cnpj', 'CNPJ', '<input class="entrada" id="c-cnpj" inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00" value="' + esc(v.cnpj || '') + '">') + '</div>'
        : '<div class="ac2-g2">' + campo('c-email', 'E-mail', '<input class="entrada" id="c-email" type="email" autocomplete="email" inputmode="email" placeholder="nome@kolpingsp.org">') +
            campo('c-funcao', 'Função', '<select class="entrada" id="c-funcao">' + sel(FUNCOES, v.funcao) + '</select>') + '</div>');
  }
  function lerCampos(area, tipo) {
    var g = function (id) { var el = area.querySelector('#' + id); return el ? el.value.trim() : ''; };
    return { tipo: tipo, nome: g('c-nome').replace(/\s+/g, ' '), celular: g('c-cel'), funcao: tipo === 'equipe' ? g('c-funcao') : '', cargo: tipo === 'empresa' ? g('c-cargo') : '',
      empresa: tipo === 'empresa' ? g('c-emp') : '', cnpj: tipo === 'empresa' ? ui.soNumeros(g('c-cnpj')) : '' };
  }
  function conferirCampos(d) {
    if (d.nome.length < 3 || d.nome.indexOf(' ') < 0) return 'Informe o nome completo.';
    if (ui.soNumeros(d.celular).length < 10) return 'Informe o celular com DDD.';
    if (d.tipo === 'equipe' && !d.funcao) return 'Escolha a sua função.';
    if (d.tipo === 'empresa') {
      if (!d.cargo) return 'Escolha o seu cargo.';
      if (d.empresa.length < 2) return 'Informe o nome da empresa.';
      if (!ui.cnpjValido(d.cnpj)) return 'O CNPJ não é válido. Confira os números.';
    }
    return '';
  }
  function formCadastro(raiz, tipo) {
    tipo = tipo || 'equipe';
    var area = raiz.querySelector('#area-form');
    var guard = lerCampos(area, tipo);
    area.innerHTML =
      '<div class="ac2-tipo" role="radiogroup" aria-label="Quem é você?">' +
        '<button type="button" role="radio" data-tipo="equipe" aria-checked="' + (tipo === 'equipe') + '"><span class="ic">' + IC_EQ + '</span><span><b>Equipe Kolping</b>Kolping Estadual SP</span></button>' +
        '<button type="button" role="radio" data-tipo="empresa" aria-checked="' + (tipo === 'empresa') + '"><span class="ic">' + IC_EMP + '</span><span><b>Empresa parceira</b>RH ou gestor da vaga</span></button></div>' +
      '<form class="form ac2-form" novalidate>' + camposTipo(tipo, guard) +
        '<div class="ac2-g2">' + ui.campoSenha('c-senha', 'Senha', 'new-password') + ui.campoSenha('c-senha2', 'Repita a senha', 'new-password') + '</div>' +
        '<span class="dica">Pelo menos ' + C.senhaMinima + ' caracteres, com letras e números.</span>' +
        '<label class="ac2-ck"><input type="checkbox" id="c-lgpd"><span>Li e aceito a <button type="button" class="btn-link" id="ver-politica">Política de Privacidade (LGPD)</button> e autorizo o uso dos meus dados para acesso ao sistema.</span></label>' +
        '<button type="submit" class="btn btn-pri btn-bloco">Criar cadastro</button>' +
        '<div class="ac2-nota">' + IC_INFO + '<span>' + (tipo === 'empresa' ? 'Depois de confirmar o e-mail, a Kolping confere a empresa e libera o acesso ao portal.' : 'Depois de confirmar o e-mail, a coordenação libera o seu acesso. Com e-mail @kolpingsp.org, prefira "Entrar com Google".') + '</span></div>' +
        '<button type="button" class="btn-link ac2-volta" id="ir-entrar">Já tenho cadastro · Entrar</button>' +
      '</form>';
    ui.ligarVerSenha(area);
    mascaraTel(area.querySelector('#c-cel')); var cn = area.querySelector('#c-cnpj'); if (cn) mascaraCNPJ(cn);
    area.querySelectorAll('[data-tipo]').forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-tipo') !== tipo) formCadastro(raiz, b.getAttribute('data-tipo')); }); });
    area.querySelector('#ver-politica').addEventListener('click', function (ev) { ev.preventDefault(); politica(); });
    area.querySelector('#ir-entrar').addEventListener('click', function () { mostrarAcesso(raiz, 'entrar'); });
    area.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var d = lerCampos(area, tipo);
      var email = area.querySelector('#c-email').value.trim().toLowerCase();
      var s1 = area.querySelector('#c-senha').value, s2 = area.querySelector('#c-senha2').value;
      var erroC = conferirCampos(d);
      if (erroC) { msg(raiz, 'erro', erroC); return; }
      if (!emailValido(email)) { msg(raiz, 'erro', 'Informe um e-mail válido.'); return; }
      if (s1.length < C.senhaMinima || !/[a-zA-Z]/.test(s1) || !/[0-9]/.test(s1)) {
        msg(raiz, 'erro', 'A senha precisa ter pelo menos ' + C.senhaMinima + ' caracteres, com letras e números.'); return;
      }
      if (s1 !== s2) { msg(raiz, 'erro', 'As duas senhas não são iguais.'); return; }
      if (!area.querySelector('#c-lgpd').checked) { msg(raiz, 'erro', 'Para continuar, aceite a Política de Privacidade.'); return; }
      msg(raiz, '', '');
      await executar(ev.submitter || area.querySelector('[type=submit]'), 'Criando…', async function () {
        var r = await sb.auth.signUp({
          email: email, password: s1,
          options: { data: { nome: d.nome, tipo: d.tipo, celular: d.celular, funcao: d.funcao, cargo: d.cargo, empresa: d.empresa, cnpj: d.cnpj, lgpd: true }, emailRedirectTo: api.enderecoDoSite() }
        });
        if (r.error) { msg(raiz, 'erro', api.traduzErro(r.error)); return; }
        // E-mail já cadastrado: o Supabase devolve um usuário sem identidades
        if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) {
          msg(raiz, 'erro', 'Já existe um cadastro com este e-mail. Use "Entrar" ou "Esqueci minha senha".'); return;
        }
        if (r.data && r.data.session) return; // confirmação de e-mail desligada: entra direto
        telaConfira(raiz, email);
      });
    });
  }

  /* ---------- 4.33.3 · Passos do cadastro: Cadastro › E-mail › Aprovação › Acesso ---------- */
  function passos(n) {
    return '<ol class="ac2-pas">' + ['Cadastro', 'E-mail', 'Aprovação', 'Acesso'].map(function (t, k) {
      return '<li class="' + (k < n ? 'ok' : k === n ? 'at' : '') + '"><b>' + (k < n ? '✓' : k + 1) + '</b>' + t + '</li>'; }).join('') + '</ol>';
  }
  var IC_MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>';
  var IC_REL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function telaConfira(raiz, email) {
    raiz.innerHTML = moldura('<div class="ac2-big">' + IC_MAIL + '</div>' + cabCartao('Confira seu e-mail', 'Falta pouco para o seu acesso') + passos(1) +
      '<div id="area-msg"></div><p class="ac2-tx">Enviamos um link de confirmação para:</p><div class="ac2-email">' + esc(email) + '<small>Não encontrou? Procure no spam ou lixo eletrônico.</small></div>' +
      '<button type="button" class="btn btn-pri btn-bloco" id="cf-entrar">Já confirmei · Entrar</button>' +
      '<button type="button" class="btn btn-bloco" id="cf-reenv">Reenviar e-mail</button>' +
      '<p class="ac2-mut">E-mail errado? <button type="button" class="btn-link" id="cf-volta">Voltar e corrigir</button></p>');
    raiz.querySelector('#cf-entrar').addEventListener('click', function () { mostrarAcesso(raiz, 'entrar'); });
    raiz.querySelector('#cf-volta').addEventListener('click', function () { mostrarAcesso(raiz, 'cadastro'); });
    raiz.querySelector('#cf-reenv').addEventListener('click', function (ev) {
      executar(ev.currentTarget, 'Enviando…', async function () {
        var r = await sb.auth.resend({ type: 'signup', email: email, options: { emailRedirectTo: api.enderecoDoSite() } });
        msg(raiz, r.error ? 'erro' : 'ok', r.error ? api.traduzErro(r.error) : 'E-mail reenviado. Confira também o spam.');
      });
    });
  }

  /* ---------- 4.33.3 · Cadastro em análise (entrou, mas ainda não foi aprovado) ---------- */
  async function telaAnalise(raiz, perfil, op) {
    op = op || {};
    var d = null; try { var r = await sb.rpc('meu_cadastro'); if (!r.error) d = r.data; } catch (x) { /* SQL 43 ainda não rodou */ }
    d = d || {};
    var emp = d.tipo === 'empresa', corr = d.situacao === 'correcao';
    var primeiro = String(perfil.nome || '').split(' ')[0]; primeiro = primeiro ? primeiro.charAt(0) + primeiro.slice(1).toLowerCase() : '';
    var linhas = d.tipo ? (emp ? [['Tipo', 'Empresa parceira'], ['Empresa', d.empresa], ['CNPJ', d.cnpj ? ui.formatarCNPJ(d.cnpj) : ''], ['Cargo', d.cargo], ['Celular', d.celular]]
                               : [['Tipo', 'Equipe Kolping'], ['Organização', 'Kolping Estadual de São Paulo'], ['Função', d.funcao], ['Celular', d.celular]]) : [['E-mail', perfil.email]];
    if (d.enviado_em) linhas.push(['Enviado em', new Date(d.enviado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às')]);
    raiz.innerHTML = moldura('<div class="ac2-big">' + IC_REL + '</div>' + cabCartao(corr ? 'Ajuste o seu cadastro' : 'Cadastro em análise', 'Olá' + (primeiro ? ', ' + primeiro : '') + '! Seu e-mail foi confirmado.') + passos(2) +
      '<div id="area-msg">' + (corr ? aviso('erro', 'A Kolping pediu uma correção: ' + (d.motivo || 'confira os seus dados.')) : '') + '</div>' +
      (corr ? '' : '<p class="ac2-tx">' + (emp ? 'A Kolping está conferindo' : 'A coordenação está conferindo') + ' seus dados. Assim que for aprovado, você recebe um e-mail e já pode entrar.</p>') +
      '<dl class="ac2-dl">' + linhas.filter(function (l) { return l[1]; }).map(function (l) { return '<dt>' + esc(l[0]) + '</dt><dd>' + esc(l[1]) + '</dd>'; }).join('') + '</dl>' +
      (d.tipo ? '<button type="button" class="btn ' + (corr ? 'btn-pri ' : '') + 'btn-bloco" id="an-corr">Corrigir meus dados</button>' : '') +
      '<div class="ac2-dupla"><button type="button" class="btn" id="an-ver">Verificar novamente</button><button type="button" class="btn" id="an-sair">Sair</button></div>' +
      '<p class="ac2-mut">Dúvidas: coordenacao@kolping-sp.org.br · (11) 4183-6018</p>');
    raiz.querySelector('#an-ver').addEventListener('click', function () { if (op.recarregar) op.recarregar(); });
    raiz.querySelector('#an-sair').addEventListener('click', function () { if (op.sair) op.sair(); });
    var bc = raiz.querySelector('#an-corr'); if (bc) bc.addEventListener('click', function () {
      var j = ui.janela({ titulo: 'Corrigir meus dados', largura: 560, corpo: '<div class="ac2-form">' + camposTipo(d.tipo, { nome: perfil.nome, celular: d.celular, funcao: d.funcao, cargo: d.cargo, empresa: d.empresa, cnpj: d.cnpj ? ui.formatarCNPJ(d.cnpj) : '' }) + '</div>',
        botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Salvar e reenviar', principal: true, aoClicar: async function (f) {
          var box = f.querySelector('.ac2-form'); var em = box.querySelector('#c-email'); if (em) em.closest('.campo').remove();
          var n = lerCampos(f, d.tipo), e2 = conferirCampos(n);
          if (e2) { ui.toast(e2, 'erro'); return false; }
          var r2 = await sb.rpc('meu_cadastro_corrigir', { p_dados: n });
          if (r2.error) { ui.toast(api.traduzErro(r2.error), 'erro'); return false; }
          ui.toast('Dados enviados para nova conferência.', 'ok'); if (op.recarregar) op.recarregar();
        } }] });
      var em0 = j.elemento.querySelector('#c-email'); if (em0) em0.closest('.campo').style.display = 'none';
      mascaraTel(j.elemento.querySelector('#c-cel')); var c2 = j.elemento.querySelector('#c-cnpj'); if (c2) mascaraCNPJ(c2);
    });
  }

  /* ---------- 4.33.3 · Política de Privacidade (versão curta, para revisão da Kolping) ---------- */
  function politica() {
    ui.janela({ titulo: 'Política de Privacidade', largura: 640, corpo: '<div class="ac2-pol">' +
      '<p>A <b>Kolping Estadual de São Paulo</b> (R. Rio Branco, 36 · Cohab II · Carapicuíba/SP) é a responsável pelos dados tratados no sistema Classificação Final do Projeto Gol Jovens Talentos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>' +
      '<h3>Quais dados</h3><p>Do seu cadastro: nome, e-mail, celular, função ou cargo e, para empresas, o nome e o CNPJ da empresa. Também registramos a data do aceite desta política e os acessos ao sistema.</p>' +
      '<h3>Para quê</h3><p>Para identificar você, liberar e controlar o acesso, entrar em contato sobre os processos seletivos e manter o registro de quem fez cada ação no sistema.</p>' +
      '<h3>Com quem compartilhamos</h3><p>Os dados ficam em serviços de nuvem contratados para o funcionamento do sistema (banco de dados e envio de e-mails). Não vendemos nem cedemos dados a terceiros. Empresas parceiras veem apenas os dados dos processos da própria empresa.</p>' +
      '<h3>Por quanto tempo</h3><p>Enquanto o seu acesso estiver ativo e, depois, pelo prazo necessário para cumprir obrigações legais e de prestação de contas do projeto.</p>' +
      '<h3>Seus direitos</h3><p>Você pode pedir a confirmação, o acesso, a correção ou a exclusão dos seus dados, e revogar este consentimento, pelo e-mail <b>coordenacao@kolping-sp.org.br</b> ou pelo telefone (11) 4183-6018.</p>' +
      '<p class="dica">Versão de dezembro de 2026.</p></div>' });
  }

  function formEsqueci(raiz) {
    raiz.querySelectorAll('[data-aba]').forEach(function (b) { b.setAttribute('aria-selected', 'false'); });
    var area = raiz.querySelector('#area-form');
    area.innerHTML =
      '<form class="form" novalidate>' +
        '<label class="campo" for="r-email"><span>E-mail <span class="obrig">*</span></span>' +
        '<input class="entrada" id="r-email" type="email" required autocomplete="email" inputmode="email"></label>' +
        '<button type="submit" class="btn btn-pri btn-bloco">Enviar link</button>' +
        '<button type="button" class="btn-link" id="voltar">Voltar para entrar</button>' +
      '</form>';
    area.querySelector('#voltar').addEventListener('click', function () { mostrarAcesso(raiz, 'entrar'); });
    area.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var email = area.querySelector('#r-email').value.trim().toLowerCase();
      if (!emailValido(email)) { msg(raiz, 'erro', 'Informe um e-mail válido.'); return; }
      await executar(ev.submitter || area.querySelector('[type=submit]'), 'Enviando…', async function () {
        var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: api.enderecoDoSite() });
        if (r.error) { msg(raiz, 'erro', api.traduzErro(r.error)); return; }
        // Mesma mensagem exista ou não o cadastro (não revela quem tem conta)
        mostrarAcesso(raiz, 'entrar', { tipo: 'ok', texto: 'Se existir um cadastro com ' + email +
          ', você vai receber um e-mail com o link para criar uma nova senha. Confira também o spam.' });
      });
    });
  }

  /* ---------- Nova senha (depois de clicar no link do e-mail) ---------- */
  function mostrarNovaSenha(raiz, aoConcluir) {
    raiz.innerHTML = moldura(cabCartao('Criar nova senha', 'Escolha uma senha nova para entrar') + '<div id="area-msg"></div>' +
      '<form class="form" novalidate>' +
        ui.campoSenha('n-senha', 'Nova senha', 'new-password') +
        '<span class="dica">Pelo menos ' + C.senhaMinima + ' caracteres, com letras e números.</span>' +
        ui.campoSenha('n-senha2', 'Repita a nova senha', 'new-password') +
        '<button type="submit" class="btn btn-pri btn-bloco">Salvar nova senha</button>' +
      '</form>');
    ui.ligarVerSenha(raiz);
    raiz.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var s1 = raiz.querySelector('#n-senha').value, s2 = raiz.querySelector('#n-senha2').value;
      if (s1.length < C.senhaMinima || !/[a-zA-Z]/.test(s1) || !/[0-9]/.test(s1)) {
        msg(raiz, 'erro', 'A senha precisa ter pelo menos ' + C.senhaMinima + ' caracteres, com letras e números.'); return;
      }
      if (s1 !== s2) { msg(raiz, 'erro', 'As duas senhas não são iguais.'); return; }
      await executar(ev.submitter || raiz.querySelector('[type=submit]'), 'Salvando…', async function () {
        var r = await sb.auth.updateUser({ password: s1 });
        if (r.error) { msg(raiz, 'erro', api.traduzErro(r.error)); return; }
        ui.toast('Senha alterada com sucesso.', 'ok');
        if (aoConcluir) aoConcluir();
      });
    });
  }

  window.CF.auth = { entrarCom: entrarCom, mostrarAcesso: mostrarAcesso, mostrarNovaSenha: mostrarNovaSenha, telaAnalise: telaAnalise, politica: politica };
})();
