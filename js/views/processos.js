/* =====================================================================
   Classificação Final · views/processos.js
   Processos: lista em cards, novo/editar em 4 passos e painel.
   Endereços: #/processos (lista) e #/processos/<id> (painel).
   Avaliador consulta; só o administrador cria, altera e exclui.
   ===================================================================== */
(function () {
  'use strict';
  var ui = window.CF.ui, api = window.CF.api, dados = window.CF.dados, esc = ui.esc;
  var SITUACOES = {
    montagem: ['Em montagem', '#8b6fd6'], andamento: ['Em andamento', '#ee7330'],
    revisao: ['Em revisão', '#3557e0'], liberado: ['Liberado', '#3f8f9a'], cancelado: ['Cancelado', '#6f6869']
  };
  var NIVEIS = { iniciante: 'Iniciante', jovem_aprendiz: 'Jovem Aprendiz' };
  var logos = {};

  function erro(e) { console.error(e); ui.toast(api.traduzErro(e), 'erro'); }
  function porId(l, id) { return l.filter(function (x) { return x.id === id; })[0]; }
  function fmtNota(n) { return n == null ? '' : Number(n).toFixed(2).replace('.', ','); }
  function numero(v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; }
  function dataBR(d) { if (!d) return ''; var p = String(d).split('-'); return p[2] + '/' + p[1]; }
  function periodo(p) {
    if (!p.data_inicio && !p.data_fim) return 'a definir';
    if (p.data_inicio && p.data_fim && p.data_inicio !== p.data_fim) return dataBR(p.data_inicio) + '–' + dataBR(p.data_fim);
    return dataBR(p.data_inicio || p.data_fim);
  }
  function turmasDe(ag, pid) { return ag ? ag.turmas.filter(function (t) { return t.processo_id === pid; }) : []; }
  function diasDaTurma(ag, tid) { return ag ? ag.dias.filter(function (d) { return d.turma_id === tid; }).map(function (d) { return d.data; }).sort() : []; }
  // Período a partir das turmas; sem turmas, usa a previsão do processo
  function periodoReal(ag, p) {
    var dias = []; turmasDe(ag, p.id).forEach(function (t) { dias = dias.concat(diasDaTurma(ag, t.id)); });
    if (!dias.length) return periodo(p);
    dias.sort(); var a = dias[0], b = dias[dias.length - 1];
    return a === b ? dataBR(a) : dataBR(a) + '–' + dataBR(b);
  }
  function selo(s) { var x = SITUACOES[s] || SITUACOES.montagem; return '<span class="st" style="--sc:' + x[1] + '"><i></i>' + esc(x[0]) + '</span>'; }
  function logoHTML(emp, classe) { return '<span class="logo-mini ' + (classe || '') + '" data-logo="' + esc((emp && emp.logo_path) || '') + '">' + (emp && emp.logo_path ? '' : 'SEM LOGO') + '</span>'; }
  function carregarLogos(raiz) {
    raiz.querySelectorAll('[data-logo]').forEach(function (el) {
      var c = el.getAttribute('data-logo'); if (!c) return;
      var pronto = function (u) {   // 4.33.2 · se a imagem não carregar, mostra SEM LOGO (nada de ícone quebrado)
        if (!u) { el.textContent = 'SEM LOGO'; return; }
        var im = new Image(); im.alt = ''; im.onerror = function () { delete logos[c]; el.textContent = 'SEM LOGO'; };
        im.onload = function () { el.innerHTML = ''; el.appendChild(im); }; im.src = u; };
      if (logos[c]) { pronto(logos[c]); return; }
      dados.empresas.urlLogo(c).then(function (u) { logos[c] = u; pronto(u); });
    });
  }
  function idDaRota() { var m = (window.location.hash || '').match(/^#\/processos\/([0-9a-z-]{8,})/i); return m ? m[1] : null; }

  window.CF.telas = window.CF.telas || {};
  window.CF.telas.processos = function (area, ctx) {
    var mj = (window.location.hash || '').match(/^#\/processos\/([0-9a-z-]{8,})\/jovens/i);
    if (mj) { window.CF.telas.jovensProcesso(area, ctx, mj[1]); return; }
    var mf = (window.location.hash || '').match(/^#\/processos\/([0-9a-z-]{8,})\/ficha\/([0-9a-z-]{8,})/i);
    if (mf) { window.CF.telas.ficha(area, ctx, mf[1], mf[2]); return; }
    var mc = (window.location.hash || '').match(/^#\/processos\/([0-9a-z-]{8,})\/(classificacao|revisao)/i);
    if (mc) { window.CF.telas[mc[2]](area, ctx, mc[1]); return; }
    var id = idDaRota();
    if (id) painel(area, ctx, id); else lista(area, ctx);
  };

  /* ================================================================
     AVALIAR NO CARTÃO (substitui o item Avaliar do menu)
     · Avaliar: 1 turma abre direto; 2 ou mais, escolhe a turma
     · Baixar para usar sem internet / ✓ Salvo neste aparelho · Atualizar
     · sem internet: aparecem os processos salvos neste aparelho
     ================================================================ */
  var D = window.CF.datas, OFF = window.CF.offline;
  function salvasDe(turmas) { var g = OFF ? OFF.turmas() : {}; return turmas.map(function (t) { return g[t.id]; }); }
  function areaAvaliar(p, turmas) {
    if (p.situacao !== 'andamento') return p.situacao === 'montagem' ? '<p class="dica proc-av-dica">Avaliar aparece quando o processo for iniciado</p>' : '';
    if (!turmas.length) return '<p class="dica proc-av-dica">Sem turmas para avaliar</p>';
    var sv = salvasDe(turmas), todas = sv.every(Boolean);
    var quando = todas ? sv.map(function (x) { return x.baixado_em || ''; }).sort()[0] : '';
    var hm = quando ? new Date(quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    var dt = quando && quando.slice(0, 10) !== D.hoje() ? new Date(quando).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' : '';
    var bloq = !navigator.onLine && !sv.some(Boolean);
    return '<div class="proc-av"><button type="button" class="btn btn-pri btn-p" data-av="' + p.id + '"' + (bloq ? ' disabled' : '') + '>✏️ Avaliar</button>' +
      (todas ? '<button type="button" class="btn btn-p proc-salvo2" data-bx="' + p.id + '" title="Salvo neste aparelho · ' + dt + hm + (navigator.onLine ? ' · clique para atualizar' : '') + '"' + (navigator.onLine ? '' : ' disabled') + '>✓ Salvo ' + (dt || 'hoje ') + hm + (navigator.onLine ? ' · Atualizar' : '') + '</button>'
             : (navigator.onLine ? '<button type="button" class="btn btn-p" data-bx="' + p.id + '">⬇ Baixar sem internet</button>' : '<p class="dica proc-av-dica">Não foi baixado: precisa de internet</p>')) + '</div>';
  }
  var cacheTurmas = {};   // processo → turmas (para os botões)
  function ligarCartoes(box, redesenhar) {
    box.querySelectorAll('.proc[data-href]').forEach(function (c) {
      c.addEventListener('click', function (ev) { if (ev.target.closest('button, a')) return; window.location.hash = c.getAttribute('data-href'); });
      c.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target === c) window.location.hash = c.getAttribute('data-href'); });
    });
    box.querySelectorAll('[data-av]').forEach(function (b) { b.addEventListener('click', function () { abrirAvaliar(b.getAttribute('data-av')); }); });
    box.querySelectorAll('[data-bx]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        var pid = b.getAttribute('data-bx'), ts = cacheTurmas[pid] || [];
        ui.executar(ev.currentTarget, 'Baixando…', async function () {
          try { for (var i = 0; i < ts.length; i++) OFF.guardarTurma(await dados.avaliacao.baixarTurma(ts[i].id)); ui.toast(ts.length > 1 ? 'Turmas salvas neste aparelho.' : 'Turma salva neste aparelho.', 'ok'); redesenhar(); }
          catch (e) { erro(e); }
        });
      });
    });
  }
  function abrirAvaliar(pid) {
    var ts = cacheTurmas[pid] || [], h = D.hoje();
    if (!navigator.onLine) { var g = OFF.turmas(); ts = ts.filter(function (t) { return g[t.id]; }); }
    if (ts.length === 1) { window.location.hash = '#/avaliar/' + ts[0].id; return; }
    if (!ts.length) { ui.toast('Nenhuma turma disponível neste aparelho.', 'erro'); return; }
    var ord = ts.slice().sort(function (a, b) { return String(a.dias[0] || '').localeCompare(String(b.dias[0] || '')); });
    var prox = ord.filter(function (t) { return t.dias.length && t.dias[t.dias.length - 1] >= h; })[0];
    ui.janela({ titulo: 'Qual turma avaliar?', confirmarDescarte: false,
      corpo: ord.map(function (t) {
        var hoje = t.dias.indexOf(h) >= 0, tag = hoje ? '<span class="pill" style="background:var(--laranja);color:#fff">Hoje</span>' : (prox && prox.id === t.id ? '<span class="pill" style="background:#2f6fd0;color:#fff">Próxima</span>' : '');
        return '<a class="proc-tlin" href="#/avaliar/' + t.id + '"><div><b>' + esc(t.nome) + '</b><small>' + esc(t.dias.length ? D.listaDias(t.dias) : 'sem data') + '</small></div>' + tag + '<span class="btn btn-p">Abrir</span></a>';
      }).join(''),
      botoes: [{ texto: 'Fechar', acao: 'fechar' }] });
    document.querySelectorAll('.proc-tlin').forEach(function (a) { a.addEventListener('click', function () { document.querySelectorAll('.janela-fundo').forEach(function (f) { f.remove(); }); }); });
  }
  // guarda um resumo dos processos para mostrar sem internet
  function guardarResumo(procs, empresas, ag) {
    try {
      var r = procs.filter(function (p) { return p.situacao === 'andamento'; }).map(function (p) {
        var e = porId(empresas, p.empresa_id) || {};
        var ts = turmasDe(ag, p.id).map(function (t) { return { id: t.id, nome: t.nome, dias: diasDaTurma(ag, t.id) }; });
        cacheTurmas[p.id] = ts;
        return { id: p.id, empresa: e.nome_fantasia || e.razao_social || '', vaga: p.vaga, identificacao: p.identificacao, situacao: p.situacao, turmas: ts };
      });
      procs.forEach(function (p) { if (!cacheTurmas[p.id]) cacheTurmas[p.id] = turmasDe(ag, p.id).map(function (t) { return { id: t.id, nome: t.nome, dias: diasDaTurma(ag, t.id) }; }); });
      localStorage.setItem('cf_procs_resumo', JSON.stringify(r));
    } catch (e) { /* sem armazenamento */ }
  }
  function semInternet(area) {
    var r = []; try { r = JSON.parse(localStorage.getItem('cf_procs_resumo') || '[]'); } catch (e) { r = []; }
    var g = OFF ? OFF.turmas() : {};
    Object.keys(g).forEach(function (id) {   // turmas salvas que não estão no resumo
      var s = g[id]; if (!s || !s.processo) return;
      if (r.some(function (p) { return p.turmas.some(function (t) { return t.id === id; }); })) return;
      var p = r.filter(function (x) { return x.id === s.processo.id; })[0];
      if (!p) { p = { id: s.processo.id, empresa: (s.empresa && s.empresa.nome) || '', vaga: s.processo.vaga, identificacao: s.processo.identificacao, situacao: 'andamento', turmas: [] }; r.push(p); }
      p.turmas.push({ id: id, nome: s.turma.nome, dias: s.dias });
    });
    r.forEach(function (p) { cacheTurmas[p.id] = p.turmas; });
    var box = area.querySelector('#procs');
    ['#abas-p', '#filtros', '.barra'].forEach(function (sel) { var x = area.querySelector(sel); if (x) x.classList.add('oculto'); });
    var nb = area.querySelector('#b-novo'); if (nb) nb.classList.add('oculto');
    box.innerHTML = '<div class="aviso aviso-info" style="margin-bottom:14px">' + ui.icone('alerta', 18) + '<span>Sem internet: aparecem os processos salvos neste aparelho. Os lançamentos ficam guardados e são enviados quando a conexão voltar.</span></div>' +
      (r.length ? '<div class="procs">' + r.map(function (p) {
        var sv = p.turmas.some(function (t) { return g[t.id]; });
        return '<div class="card proc' + (sv ? '' : ' proc-off') + '" style="--sc:#ee7330"><div class="proc-cab"><div class="proc-tit"><h3>' + esc(p.empresa || 'Empresa') + '</h3><small>' + esc(p.vaga + (p.identificacao ? ' · ' + p.identificacao : '')) + '</small></div></div>' +
          '<div class="nums"><div><b>' + p.turmas.length + '</b><span>turmas</span></div></div>' + areaAvaliar(p, p.turmas) + '</div>';
      }).join('') + '</div>' : '<div class="card vazio">Nenhum processo salvo neste aparelho. Com internet, use "⬇ Baixar para usar sem internet" no cartão do processo.</div>');
    ligarCartoes(box, function () { semInternet(area); });
  }

  /* Escolas, CKs e origens das turmas de profiling */
  async function origensDados() {
    var r = await Promise.all([window.CF.sb.from('escolas').select('*').order('nome'), window.CF.sb.from('cks').select('*').order('nome'), window.CF.sb.from('processo_origens').select('*')]);
    return { escolas: (r[0] && r[0].data) || [], cks: (r[1] && r[1].data) || [], origens: (r[2] && r[2].data) || [] };
  }
  function nomeOrigens(ori, procId) {
    return (ori.origens || []).filter(function (o) { return o.processo_id === procId; }).map(function (o) {
      var x = o.escola_id ? porId(ori.escolas, o.escola_id) : porId(ori.cks, o.ck_id); return x ? x.nome : ''; }).filter(Boolean).join(' · ');
  }
  window.CF.origensDados = origensDados; window.CF.nomeOrigens = nomeOrigens;
  window.CF.telas.escolas = function (area, ctx) { lista(area, ctx, 'escola'); };

  /* ================================================================
     LISTA
     ================================================================ */
  async function lista(area, ctx, tipoL) {
    var admin = ctx.perfil.perfil === 'admin', ESC = tipoL === 'escola', ori = { escolas: [], cks: [], origens: [] };
    var filtroSit = 'todos', busca = '', aba = 'aberto', ano = '';
    area.innerHTML = '<header class="cabecalho"><div><h1>' + (ESC ? 'Profiling Escolas' : 'Profiling Empresas') + '</h1><p>' + (ESC ? 'Turmas de alunos das escolas e das CKs' : 'Processos seletivos de cada empresa parceira') + '</p></div>' +
      (admin ? '<button type="button" class="btn btn-pri" id="b-novo">' + ui.icone('mais', 17) + (ESC ? 'Nova turma de profiling' : 'Novo Profiling Empresa') + '</button>' : '') + '</header>' +
      '<div id="resumo-p"></div><div class="proc-bar"><div class="segmentos abas-proc" role="tablist" id="abas-p"></div>' +
      '<div class="barra"><label class="busca">' + ui.icone('busca', 17) + '<span class="sr">Buscar</span><input type="search" id="busca-p" placeholder="Buscar por empresa, vaga ou processo"></label><select class="entrada oculto" id="ano-p" aria-label="Ano" style="width:170px"></select></div>' +
      '<div class="filtros" id="filtros" role="group" aria-label="Situação"></div></div><div id="procs"><div class="girando" style="margin:30px auto"></div></div>';
    ui.seletorVisao(area, ESC ? 'profiling-escolas' : 'profiling-empresas', 'cards');
    var procs = [], empresas = [], ag = null, nJovens = {};
    try { var r = await Promise.all([dados.processos.listar(), dados.empresas.listar().catch(function () { return []; }), dados.agenda.carregarTudo().catch(function () { return null; }), dados.jovens.todasParticipacoes().catch(function () { return []; })]); procs = r[0]; empresas = r[1]; ag = r[2];
      r[3].forEach(function (x) { nJovens[x.processo_id] = (nJovens[x.processo_id] || 0) + 1; });
      if (!empresas.length && ag) empresas = ag.empresas;
      procs = procs.filter(function (p) { return (p.tipo || 'empresa') === (ESC ? 'escola' : 'empresa'); });
      if (ESC) ori = await origensDados().catch(function () { return ori; }); }
    catch (e) {
      if (!navigator.onLine || /fetch|network|internet/i.test(String(e && e.message))) { semInternet(area); return; }
      erro(e); area.querySelector('#procs').innerHTML = '<div class="aviso aviso-erro">' + ui.icone('alerta', 18) + '<span>' + esc(api.traduzErro(e)) + '</span></div>'; return;
    }
    guardarResumo(procs, empresas, ag);
    try { (function () {   // 4.32.1 · resumo do ano no topo
      var anoA = String(new Date().getFullYear()), noAno = procs.filter(function (p) { return p.situacao !== 'cancelado' && String(dataFim(p) || '').slice(0, 4) === anoA; });
      var jov = noAno.reduce(function (n, p) { return n + (nJovens[p.id] || 0); }, 0);
      var and = procs.filter(function (p) { return p.situacao === 'andamento'; }).length, mont = procs.filter(function (p) { return p.situacao === 'montagem'; }).length;
      var fin = noAno.filter(function (p) { return p.situacao === 'liberado'; }).length;
      area.querySelector('#resumo-p').innerHTML = ui.resumo([
        ['#ee7330', ESC ? '🎓' : '🏢', noAno.length, (ESC ? 'turmas' : 'processos') + ' em ' + anoA, mont ? mont + ' em montagem' : ''],
        ['#2f6fd0', '👥', jov, ESC ? 'alunos no ano' : 'jovens no ano', ''],
        ['#E9B500', '⏳', and, 'em andamento', ''],
        ['#3FA66B', '✓', fin, ESC ? 'concluídas no ano' : 'liberados no ano', '']]);
    })(); } catch (e) { console.warn('resumo', e); }
    if (admin) area.querySelector('#b-novo').addEventListener('click', function () { if (ESC) novaTurmaEscola(ctx, ag); else assistente(null, 1, ctx, null, 'empresa'); });
    if (ESC) { var ib = area.querySelector('#busca-p'); if (ib) ib.placeholder = 'Buscar por turma, escola ou CK'; }
    area.querySelector('#busca-p').addEventListener('input', function (e) { busca = ui.normalizar(e.target.value); desenhar(); });

    var FIM = ['liberado', 'cancelado'];
    function dataFim(p) { var d = []; turmasDe(ag, p.id).forEach(function (t) { d = d.concat(diasDaTurma(ag, t.id)); }); d.sort(); return d[d.length - 1] || (p.criado_em || '').slice(0, 10); }
    function desenhar() {
      var abertos = procs.filter(function (p) { return FIM.indexOf(p.situacao) < 0; }), fins = procs.filter(function (p) { return FIM.indexOf(p.situacao) >= 0; });
      var ab = area.querySelector('#abas-p');
      ab.innerHTML = '<button type="button" data-aba="aberto" aria-pressed="' + (aba === 'aberto') + '">Em aberto · ' + abertos.length + '</button><button type="button" data-aba="fim" aria-pressed="' + (aba === 'fim') + '">Finalizados · ' + fins.length + '</button>';
      ab.querySelectorAll('[data-aba]').forEach(function (b) { b.addEventListener('click', function () { aba = b.getAttribute('data-aba'); filtroSit = 'todos'; desenhar(); }); });
      var selAno = area.querySelector('#ano-p');
      selAno.classList.toggle('oculto', aba !== 'fim');
      area.querySelector('#filtros').classList.toggle('oculto', aba === 'fim');
      if (aba === 'fim') { finalizados(fins, selAno); return; }
      var cont = { todos: abertos.length };
      Object.keys(SITUACOES).forEach(function (k) { cont[k] = abertos.filter(function (p) { return p.situacao === k; }).length; });
      var opcoes = [['todos', 'Todos']].concat(Object.keys(SITUACOES).filter(function (k) { return FIM.indexOf(k) < 0; }).map(function (k) { return [k, SITUACOES[k][0]]; }));
      var fb = area.querySelector('#filtros');
      fb.innerHTML = opcoes.map(function (o) { return '<button type="button" data-sit="' + o[0] + '" aria-pressed="' + (filtroSit === o[0]) + '">' + esc(o[1]) + ' · ' + (cont[o[0]] || 0) + '</button>'; }).join('');
      fb.querySelectorAll('[data-sit]').forEach(function (b) { b.addEventListener('click', function () { filtroSit = b.getAttribute('data-sit'); desenhar(); }); });
      var itens = abertos.filter(function (p) {
        if (filtroSit !== 'todos' && p.situacao !== filtroSit) return false;
        var e = ESC ? { nome_fantasia: nomeOrigens(ori, p.id) } : (porId(empresas, p.empresa_id) || {});
        return !busca || ui.normalizar([e.nome_fantasia, e.razao_social, p.vaga, p.identificacao].join(' ')).indexOf(busca) >= 0;
      });
      var box = area.querySelector('#procs');
      if (!itens.length) {
        box.innerHTML = '<div class="card vazio">' + (procs.length ? 'Nenhum processo encontrado.' : (ESC ? 'Nenhuma turma de profiling ainda.' + (admin ? ' Use "Nova turma de profiling" para começar.' : '') : 'Nenhum processo ainda.' + (admin ? ' Use "Novo Profiling Empresa" para começar.' : ''))) + '</div>';
        return;
      }
      box.innerHTML = '<div class="procs">' + itens.map(function (p) {
        var e = ESC ? { nome_fantasia: nomeOrigens(ori, p.id) || 'Sem origem' } : (porId(empresas, p.empresa_id) || {}), cor = (SITUACOES[p.situacao] || SITUACOES.montagem)[1];
        var per = periodoReal(ag, p);
        return '<div class="tb-c3 proc proc3" role="link" tabindex="0" data-href="#/processos/' + p.id + '" style="--c:' + cor + ';--sc:' + cor + '">' +
          '<div class="tb3-cab">' + (ESC ? '<span class="logo-mini logo-esc">🎓</span>' : logoHTML(e)) + '<div class="tb3-t"><small class="e3-k" title="' + esc((ESC ? 'Profiling Escolas' : 'Profiling Empresa') + (p.identificacao ? ' · ' + p.identificacao : '')) + '">' + (ESC ? 'PROFILING ESCOLAS' : 'PROFILING EMPRESA') + (p.identificacao ? ' · ' + esc(p.identificacao).toUpperCase() : '') + '</small><b>' + esc(e.nome_fantasia || 'Empresa') + '</b><small class="cv-sub">' + esc(p.vaga || '') + '</small></div>' +
          '<span class="tb3-selo cv-selo"><small>PERÍODO</small><i>' + esc(per) + '</i></span></div>' +
          '<div class="tb3-st cv-st">' + selo(p.situacao) + '</div>' +
          '<div class="nums"><div><b>' + turmasDe(ag, p.id).length + '</b><span>turmas</span></div><div><b>' + (nJovens[p.id] || 0) + '</b><span>' + (ESC ? 'alunos' : 'jovens') + '</span></div></div>' +
          areaAvaliar(p, turmasDe(ag, p.id).map(function (t) { return { id: t.id, nome: t.nome, dias: diasDaTurma(ag, t.id) }; })) + '</div>';
      }).join('') + '</div>';
      carregarLogos(box);
      ligarCartoes(box, function () { desenhar(); });
    }
    // Finalizados: por empresa (A–Z) e, dentro dela, do mais recente para o mais antigo
    function finalizados(fins, selAno) {
      var anos = {}; fins.forEach(function (p) { anos[dataFim(p).slice(0, 4)] = 1; });
      selAno.innerHTML = '<option value="">Todos os anos</option>' + Object.keys(anos).sort().reverse().map(function (a) { return '<option' + (a === ano ? ' selected' : '') + '>' + a + '</option>'; }).join('');
      selAno.onchange = function () { ano = selAno.value; desenhar(); };
      var itens = fins.filter(function (p) {
        var e = porId(empresas, p.empresa_id) || {};
        return (!ano || dataFim(p).slice(0, 4) === ano) && (!busca || ui.normalizar([e.nome_fantasia, e.razao_social, p.vaga, p.identificacao, dataFim(p).slice(0, 4)].join(' ')).indexOf(busca) >= 0);
      });
      var box = area.querySelector('#procs');
      if (!itens.length) { box.innerHTML = '<div class="card vazio">' + (fins.length ? 'Nenhum processo finalizado encontrado.' : 'Nenhum processo finalizado ainda. Os processos aparecem aqui quando o resultado é liberado para a empresa.') + '</div>'; return; }
      var porEmp = {}; itens.forEach(function (p) { (porEmp[p.empresa_id] = porEmp[p.empresa_id] || []).push(p); });
      var ordem = Object.keys(porEmp).sort(function (a, b) { return String((porId(empresas, a) || {}).nome_fantasia).localeCompare(String((porId(empresas, b) || {}).nome_fantasia), 'pt-BR'); });
      box.innerHTML = ordem.map(function (eid) {
        var e = porId(empresas, eid) || {}, ps = porEmp[eid].sort(function (a, b) { return dataFim(b).localeCompare(dataFim(a)); });
        return '<section class="emp-bloco"><div class="emp-cab">' + logoHTML(e) + '<div><h2>' + esc(e.nome_fantasia || 'Empresa') + '</h2><small>' + ps.length + ' processo' + (ps.length > 1 ? 's' : '') + ' finalizado' + (ps.length > 1 ? 's' : '') + ' · último em ' + window.CF.datas.completa(dataFim(ps[0])) + '</small></div></div>' +
          ps.map(function (p) {
            return '<a class="fin" href="#/processos/' + p.id + '" style="--sc:' + (SITUACOES[p.situacao] || SITUACOES.liberado)[1] + '"><span class="dt">' + window.CF.datas.completa(dataFim(p)) + '</span><div><b>' + esc(p.vaga) + '</b><small>' + esc(p.identificacao) + '</small></div>' +
              '<span class="n">' + (nJovens[p.id] || 0) + ' jovens</span>' + selo(p.situacao) + '</a>';
          }).join('') + '</section>';
      }).join('') + '<p class="dica">Processos finalizados não podem mais ser alterados. Número de aprovados e PDF chegam nas Fases 4 e 5.</p>';
      carregarLogos(box);
    }
    desenhar();
  }

  /* ================================================================
     PAINEL DO PROCESSO
     ================================================================ */
  async function painel(area, ctx, id) {
    var admin = ctx.perfil.perfil === 'admin';
    area.innerHTML = '<a class="voltar" href="#/processos" id="p-voltar">← Profiling Empresas</a><div id="painel"><div class="girando" style="margin:30px auto"></div></div>';
    var p, testesProc, empresas, b, ag, ESC = false, oriP = null;
    try {
      var r = await Promise.all([dados.processos.obter(id), dados.processos.testes(id), dados.empresas.listar().catch(function () { return []; }), dados.banco.carregarTudo(), dados.agenda.carregarTudo(), dados.jovens.doProcesso(id).catch(function () { return []; })]);
      p = r[0]; testesProc = r[1]; empresas = r[2]; b = r[3]; ag = r[4]; var jovensP = r[5];
      if (!empresas.length) empresas = ag.empresas;
    } catch (e) { erro(e); area.querySelector('#painel').innerHTML = '<div class="aviso aviso-erro">' + ui.icone('alerta', 18) + '<span>Processo não encontrado.</span></div>'; return; }
    ESC = p.tipo === 'escola';
    if (ESC) {   // turma de profiling: origem no lugar da empresa
      oriP = await origensDados().catch(function () { return { escolas: [], cks: [], origens: [] }; });
      var vt = area.querySelector('#p-voltar'); if (vt) { vt.href = '#/escolas'; vt.textContent = '← Profiling Escolas'; }
    }
    var e = ESC ? { nome_fantasia: nomeOrigens(oriP, p.id) || 'Sem origem' } : (porId(empresas, p.empresa_id) || {});
    var montagem = p.situacao === 'montagem';
    var turmas = turmasDe(ag, p.id).sort(function (x, y) { return (diasDaTurma(ag, x.id)[0] || '').localeCompare(diasDaTurma(ag, y.id)[0] || ''); });
    var podeTurma = admin && (p.situacao === 'montagem' || p.situacao === 'andamento');
    var vagasTot = turmas.reduce(function (s2, t) { return s2 + t.vagas; }, 0);
    var falta = [testesProc.length ? null : 'testes', turmas.length ? null : 'turma', jovensP.length ? null : 'jovens'].filter(Boolean);
    var incompletosJ = jovensP.filter(function (x) { return !x.termo_recebido_em || !(x.jovem && x.jovem.foto_path); }).length;
    var etapas = [['montagem', 'Montagem', 'dados, testes, turmas e jovens'], ['andamento', 'Em andamento', 'lançamento das notas'], ['revisao', 'Revisão', 'conferência e fechamento'], ['liberado', 'Liberado', 'resultado para a empresa']];
    if (p.tipo === 'escola') etapas = [['montagem', 'Montagem', 'dados, testes, turma e alunos'], ['andamento', 'Em andamento', 'presença e notas'], ['revisao', 'Consolidação', 'conferir os resultados'], ['liberado', 'Entrega', 'certificados e fichas']];
    var idxAtual = etapas.map(function (x) { return x[0]; }).indexOf(p.situacao);
    var porArea = {};
    testesProc.forEach(function (pt) { var t = porId(b.testes, pt.teste_id); var a = t && porId(b.areas, t.area_id); var n = a ? a.nome : 'SEM ÁREA'; porArea[n] = (porArea[n] || 0) + 1; });
    var resumoAreas = Object.keys(porArea).map(function (k) { return k + ' ' + porArea[k]; }).join(' · ');
    area.querySelector('#painel').innerHTML =
      '<header class="cabecalho"><div class="painel-tit">' + (ESC ? '<span class="logo-mini grande logo-esc">🎓</span>' : logoHTML(e, 'grande')) + '<div><h1>' + esc(e.nome_fantasia || '') + ' · ' + esc(p.vaga) + '</h1>' +
        '<p>' + esc(p.identificacao) + ' · período ' + esc(periodoReal(ag, p)) + '</p></div></div>' +
        '<div class="painel-acoes">' + selo(p.situacao) +
        (['andamento', 'revisao', 'liberado'].indexOf(p.situacao) >= 0 ? '<a class="btn btn-pri" href="#/processos/' + p.id + '/classificacao">🏆 Classificação</a>' : '') +
        (!ESC && ctx.perfil.perfil === 'admin' && ['andamento', 'revisao', 'liberado'].indexOf(p.situacao) >= 0 ? '<a class="btn" href="#/processos/' + p.id + '/revisao">' + ({ andamento: '📋 Enviar para revisão', revisao: '✅ Revisar e liberar', liberado: '🔓 Liberado · ver' }[p.situacao]) + '</a>' : '') +
        (admin && montagem ? '<button type="button" class="btn" id="p-editar">Editar</button><div class="iniciar-box"><button type="button" class="btn btn-pri btn-iniciar" id="p-iniciar"' + (falta.length ? ' disabled' : '') + '>Iniciar processo</button>' + (falta.length ? '<small>Falta: ' + esc(falta.join(' e ')) + '</small>' : '') + '</div>' : '') + '</div></header>' +
      '<div id="et6"></div>' +
      '<div class="grade grade-painel">' +
        '<section class="card bloco card-cor" style="--cor:var(--c-teste)"><span class="lbl">Testes</span><h2>' + testesProc.length + ' teste' + (testesProc.length === 1 ? '' : 's') + '</h2><p>' + esc(resumoAreas) + '</p>' +
          '<div class="bloco-botoes"><button type="button" class="btn btn-p" id="p-ver-testes">Ver testes</button>' + (admin && montagem ? '<button type="button" class="btn btn-p" id="p-aj-testes">Ajustar</button>' : '') + '</div></section>' +
        (function () {
          var gl = window.CF.materiais.lista(b, testesProc.map(function (pt) { return pt.teste_id; }), 0);
          var nItens = gl.reduce(function (n, g) { return n + g.itens.length; }, 0);
          return '<section class="card bloco card-cor" style="--cor:var(--c-mat)"><span class="lbl">Materiais</span><h2>' + (nItens ? nItens + ' ite' + (nItens > 1 ? 'ns' : 'm') + ' em ' + gl.length + ' teste' + (gl.length > 1 ? 's' : '') : 'Nenhum material') + '</h2>' +
            '<p>' + (nItens ? 'Lista para separar e conferir, ajustada pelo tamanho de cada turma.' : 'Os testes deste processo não têm materiais cadastrados.') + '</p>' +
            (nItens ? '<div class="bloco-botoes"><button type="button" class="btn btn-p" id="p-materiais">Ver e imprimir</button></div>' : '') + '</section>';
        })() +
        '<section class="card bloco card-cor" style="--cor:var(--c-padrao)"><span class="lbl">Notas de corte</span><h2>' + fmtNota(p.corte_aprovado) + ' · ' + fmtNota(p.corte_backup) + '</h2>' +
          '<p>Aprovado a partir de ' + fmtNota(p.corte_aprovado) + ' · Backup a partir de ' + fmtNota(p.corte_backup) + '. ' + (montagem ? 'Podem mudar até a primeira nota.' : 'Travadas neste processo.') + '</p>' +
          (admin && montagem ? '<div class="bloco-botoes"><button type="button" class="btn btn-p" id="p-aj-notas">Ajustar</button></div>' : '') + '</section>' +
        '<section class="card bloco card-cor" style="--cor:var(--c-area)"><span class="lbl">Turmas</span><h2>' + (turmas.length ? turmas.length + ' turma' + (turmas.length > 1 ? 's' : '') + ' · até ' + vagasTot + ' vagas' : 'Nenhuma turma') + '</h2>' +
          '<p>' + (turmas.length ? esc(turmas.map(function (t) { return t.nome + ': ' + diasDaTurma(ag, t.id).map(window.CF.datas.curta).join(' e '); }).join(' · ')) : 'Uma turma por dia, com 1 ou 2 dias.') + '</p>' +
          '<div class="bloco-botoes">' + (podeTurma ? '<button type="button" class="btn btn-p" id="p-nova-turma">+ Turma</button>' : '') + '</div></section>' +
        '<section class="card bloco card-cor" style="--cor:var(--c-aval)"><span class="lbl">Jovens</span><h2>' + (jovensP.length ? jovensP.length + ' jove' + (jovensP.length === 1 ? 'm' : 'ns') + ' · de ' + vagasTot + ' vagas' : 'Nenhum jovem') + '</h2>' +
          '<p>' + (jovensP.length ? (incompletosJ ? incompletosJ + ' cadastro(s) com foto ou termo pendente.' : 'Todos os cadastros completos.') : 'Cadastro, importação da lista e termos de consentimento.') + '</p>' +
          '<div class="bloco-botoes"><a class="btn btn-p" href="#/processos/' + p.id + '/jovens">' + (jovensP.length ? 'Ver jovens' : '+ Jovens') + '</a></div></section>' +
      '</div>' +
      (turmas.length ? '<section class="card bloco card-cor" style="--cor:var(--c-area)"><span class="lbl">Turmas do processo</span><div class="turmas-lista">' + turmas.map(function (t) {
        var dias = diasDaTurma(ag, t.id);
        return '<div class="tlinha"><div class="tl-txt"><b>' + esc(t.nome) + '</b><small>' + esc(window.CF.datas.listaDias(dias)) + ' · ' + dias.length + ' dia' + (dias.length > 1 ? 's' : '') + (t.horario ? ' · ' + esc(window.CF.datas.horario(t.horario)) : '') + ' · ' + t.vagas + ' vagas</small></div>' +
          (podeTurma ? '<div class="acoes"><button type="button" class="btn btn-p" data-ed-turma="' + t.id + '">Editar</button>' + '<button type="button" class="btn btn-p btn-perigo" data-ex-turma="' + t.id + '">Excluir</button>' + '</div>' : '') + '</div>';
      }).join('') + '</div><span class="dica">As datas ficam travadas na agenda. Remarcar uma turma libera os dias antigos e trava os novos.</span></section>' : '') +
      (montagem ? '<div class="aviso aviso-info">' + ui.icone('alerta', 18) + '<span>Para <b>iniciar</b>: pelo menos 1 turma, 1 jovem e 1 teste. Ao iniciar, a configuração de testes fica guardada e a lista de jovens de cada turma vai para os avaliadores. </span></div>' : '') +
      (p.observacoes ? '<section class="card bloco"><span class="lbl">Observações</span><p style="white-space:pre-wrap">' + esc(p.observacoes) + '</p></section>' : '') +
      (admin && montagem ? '<div><button type="button" class="btn-link perigo" id="p-excluir">Excluir este processo</button></div>' : '');
    carregarLogos(area);
    var q = function (s) { return area.querySelector(s); };
    if (window.CF.voo) {   // 4.33.0 · etapas do processo + plano de voo
      (async function () {
        var faltam = 0; try { ((await window.CF.sb.rpc('painel_notas_faltando')).data || []).forEach(function (f) { if (f.processo_id === p.id) faltam += +f.faltam || 0; }); } catch (x) {}
        window.CF.voo.render(q('#et6'), { p: p, turmas: turmas, diasTurma: function (tid) { return diasDaTurma(ag, tid); }, jovensP: jovensP, incompletosJ: incompletosJ, testesProc: testesProc, faltam: faltam, admin: admin, ESC: ESC });
      })();
    }
    q('#p-ver-testes').addEventListener('click', function () { verTestes(p, testesProc, b); });
    if (q('#p-materiais')) q('#p-materiais').addEventListener('click', function () { verMateriais(p, e, testesProc, b, turmas, ag); });
    var recarregarPainel = function () { window.dispatchEvent(new HashChangeEvent('hashchange')); };
    if (q('#p-nova-turma')) q('#p-nova-turma').addEventListener('click', function () { formTurma(p, null, ag, empresas, recarregarPainel); });
    area.querySelectorAll('[data-ed-turma]').forEach(function (bt) { bt.addEventListener('click', function () { formTurma(p, porId(ag.turmas, bt.getAttribute('data-ed-turma')), ag, empresas, recarregarPainel); }); });
    area.querySelectorAll('[data-ex-turma]').forEach(function (bt) {
      bt.addEventListener('click', async function () {
        var t = porId(ag.turmas, bt.getAttribute('data-ex-turma'));
        var nJ = jovensP.filter(function (x) { return x.turma_id === t.id; }).length;
        if (!nJ) {
          if (!(await ui.confirmar('Excluir a ' + t.nome + '?', 'Os dias dela ficam livres na agenda.', 'Excluir turma', 'Cancelar'))) return;
          try { await dados.agenda.excluirTurma(t.id); ui.toast('Turma excluída.', 'ok'); if (window.CF.agendaG) window.CF.agendaG.sincronizar(true); recarregarPainel(); } catch (x) { erro(x); }
          return;
        }
        var outras = turmas.filter(function (x) { return x.id !== t.id; });
        ui.janela({ titulo: 'Excluir a ' + t.nome + '?', confirmarDescarte: false,
          corpo: '<p style="margin:0;color:var(--texto-2)">A turma tem <b>' + nJ + ' jovem(ns)</b>. O que fazer com eles?</p>' +
            (outras.length ? '<label class="kit-op"><input type="radio" name="ex-op" value="mover" checked><span><b>Passar para outra turma</b><small>Os jovens mantêm o cadastro e o código.</small>' +
              '<select class="entrada" id="ex-dest" style="margin-top:8px">' + outras.map(function (o) { var oc = jovensP.filter(function (x) { return x.turma_id === o.id; }).length; return '<option value="' + o.id + '">' + esc(o.nome + ' · ' + oc + ' de ' + o.vagas + ' vagas') + '</option>'; }).join('') + '</select></span></label>' : '') +
            '<label class="kit-op"><input type="radio" name="ex-op" value="remover"' + (outras.length ? '' : ' checked') + '><span><b>Tirar os jovens do processo</b><small>Os cadastros continuam em Cadastros → Jovens.</small></span></label>' +
            '<p class="dica" style="margin:0">Os dias da turma ficam livres na agenda. Turmas com presença ou notas lançadas não podem ser excluídas.</p>',
          botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Excluir turma', principal: true, aoClicar: async function (f) {
            var op = (f.querySelector('input[name=ex-op]:checked') || {}).value;
            try {
              if (op === 'mover') await dados.agenda.excluirTurma(t.id, f.querySelector('#ex-dest').value, false);
              else await dados.agenda.excluirTurma(t.id, null, true);
              ui.toast('Turma excluída.', 'ok'); if (window.CF.agendaG) window.CF.agendaG.sincronizar(true); recarregarPainel(); return true;
            } catch (x) { erro(x); return false; }
          } }] });
      });
    });
    if (q('#p-iniciar') && !falta.length) q('#p-iniciar').addEventListener('click', async function (ev) {
      if (!(await ui.confirmar('Iniciar o processo?', 'Os testes e as competências ficam guardados como estão, e a lista de jovens de cada turma vai para os avaliadores. Depois disso, os testes e as notas de corte não podem mais ser alterados.', 'Iniciar processo', 'Cancelar'))) return;
      try { await dados.processos.iniciar(p.id); ui.toast('Processo iniciado.', 'ok'); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (x) { erro(x); }
    });
    if (q('#p-editar')) q('#p-editar').addEventListener('click', function () { assistente(p, 1, ctx, testesProc); });
    if (q('#p-aj-testes')) q('#p-aj-testes').addEventListener('click', function () { assistente(p, 2, ctx, testesProc); });
    if (q('#p-aj-notas')) q('#p-aj-notas').addEventListener('click', function () { assistente(p, 3, ctx, testesProc); });
    if (q('#p-excluir')) q('#p-excluir').addEventListener('click', async function () {
      if (!(await ui.confirmar('Excluir este processo?', 'Ele ainda está em montagem. Os dados do processo e a lista de testes escolhidos serão apagados.', 'Excluir processo', 'Cancelar'))) return;
      try { await dados.processos.excluir(p.id); ui.toast('Processo excluído.', 'ok'); window.location.hash = '#/processos'; } catch (x) { erro(x); }
    });
  }

  /* ---------- Turma: criar ou remarcar ---------- */
  function formTurma(p, t, ag, empresas, aoSalvar) {
    var D = window.CF.datas, novo = !t;
    var dias = t ? diasDaTurma(ag, t.id) : [];
    var usados = turmasDe(ag, p.id).map(function (x) { return ui.maiusculas(x.nome); });
    var sugestao = 'TURMA A';
    for (var i = 0; i < 26; i++) { var n = 'TURMA ' + String.fromCharCode(65 + i); if (usados.indexOf(n) < 0) { sugestao = n; break; } }
    var qtd = Math.max(1, dias.length || 1);
    var e = porId(empresas, p.empresa_id) || {};
    var j = ui.janela({
      titulo: (novo ? 'Nova turma' : 'Editar ' + t.nome) + ' · ' + (e.nome_fantasia || ''),
      corpo: '<div class="form-grade"><label class="campo" for="tu-nome"><span>Nome <span class="obrig">*</span></span><input class="entrada" id="tu-nome" maxlength="40" value="' + esc(t ? t.nome : sugestao) + '"></label>' +
        '<div class="campo"><span>Quantos dias?</span><div class="tu-qtd" role="group" aria-label="Quantos dias"><button type="button" class="btn btn-p" data-qmenos aria-label="Menos um dia">−</button><b id="tu-qn">' + qtd + (qtd === 1 ? ' dia' : ' dias') + '</b><button type="button" class="btn btn-p" data-qmais aria-label="Mais um dia">+</button></div></div></div>' +
        '<div id="tu-cal" class="cal-escolha"></div><div id="tu-esc"></div>' +
        '<div class="form-grade"><label class="campo" for="tu-vagas"><span>Vagas na turma</span><input class="entrada" id="tu-vagas" type="number" min="1" max="60" value="' + (t ? t.vagas : 20) + '"></label></div>' +
        '<p class="dica" style="margin:0">Riscado: o dia já tem outra turma. Em azul: evento da Google Agenda; em cinza, lilás e laranja: feriado, ponto facultativo e evento da Kolping Estadual (o sistema pergunta antes de marcar).</p>',
      botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: novo ? 'Criar turma' : 'Salvar turma', principal: true, aoClicar: async function (f) {
        var nome = ui.maiusculas(f.querySelector('#tu-nome').value.trim().replace(/\s+/g, ' ')), escolhidos = cal.valor(), vagas = parseInt(f.querySelector('#tu-vagas').value, 10);
        if (!nome) { ui.toast('Informe o nome da turma.', 'erro'); return false; }
        if (usados.some(function (u) { return u === ui.maiusculas(nome) && (!t || ui.maiusculas(t.nome) !== ui.maiusculas(nome)); })) { ui.toast('Já existe uma turma com este nome neste processo.', 'erro'); return false; }
        if (escolhidos.length !== qtd) { ui.toast(qtd === 1 ? 'Escolha o dia da turma.' : 'Escolha os ' + qtd + ' dias da turma.', 'erro'); return false; }
        if (isNaN(vagas) || vagas < 1 || vagas > 60) { ui.toast('Vagas entre 1 e 60.', 'erro'); return false; }
        try {
          var diasH = escolhidos.map(function (d) { var h = horas[d] || { inicio: '08:00', fim: '17:00' }; return { data: d, inicio: h.inicio, fim: h.fim }; });
          var ruim = diasH.filter(function (d) { return !d.inicio || !d.fim || d.fim <= d.inicio; })[0];
          if (ruim) { ui.toast('No dia ' + D.curta(ruim.data) + ', o horário de fim precisa ser depois do início.', 'erro'); return false; }
          if (window.CF.agendaG && !(await window.CF.agendaG.confirmarDias(escolhidos, espLista))) return false;
          await dados.agenda.salvarTurma({ id: t ? t.id : null, processo_id: p.id, nome: nome, vagas: vagas, dias: diasH });
          if (window.CF.agendaG) window.CF.agendaG.sincronizar(true);
          ui.toast(novo ? 'Turma criada: ' + D.listaDias(escolhidos) + '.' : 'Turma atualizada.', 'ok');
          aoSalvar(); return true;
        } catch (x) { erro(x); return false; }
      } }]
    });
    var esc2 = j.elemento.querySelector('#tu-esc'), horas = {};
    // horário de cada dia (o que já estava salvo, ou 08:00 às 17:00)
    ag.dias.filter(function (d) { return t && d.turma_id === t.id; }).forEach(function (d) { horas[d.data] = { inicio: String(d.hora_inicio || '08:00').slice(0, 5), fim: String(d.hora_fim || '17:00').slice(0, 5) }; });
    function mostrar(l) {
      esc2.innerHTML = l.map(function (d, i) {
        var h = horas[d] || (horas[d] = { inicio: (horas[l[0]] || {}).inicio || '08:00', fim: (horas[l[0]] || {}).fim || '17:00' });
        return '<div class="tu-dia"><b>Dia ' + (i + 1) + '</b><span>' + esc(D.longa(d)) + '</span><input class="entrada" type="time" data-hi="' + d + '" value="' + h.inicio + '" aria-label="Início do dia ' + (i + 1) + '"><span>às</span><input class="entrada" type="time" data-hf="' + d + '" value="' + h.fim + '" aria-label="Fim do dia ' + (i + 1) + '"></div>';
      }).join('');
      esc2.querySelectorAll('[data-hi]').forEach(function (x) { x.addEventListener('change', function () { horas[x.getAttribute('data-hi')].inicio = x.value; }); });
      esc2.querySelectorAll('[data-hf]').forEach(function (x) { x.addEventListener('change', function () { horas[x.getAttribute('data-hf')].fim = x.value; }); });
    }
    var cal = window.CF.calendario.escolher(j.elemento.querySelector('#tu-cal'), { max: qtd, selecionados: dias, ocupados: window.CF.agendaUtil.ocupados(ag, t ? t.id : null), eventos: {}, aoMudar: mostrar });
    if (window.CF.agendaG) window.CF.agendaG.eventosGoogle().then(function (l) { if (!l.length) return; cal.definirEventos(window.CF.agendaG.mapaEventos(l)); });
    var espLista = [];
    if (window.CF.agendaG) window.CF.agendaG.especiais().then(function (l) { espLista = l; if (l.length) cal.definirEspeciais(window.CF.agendaG.mapaEspeciais(l)); });
    mostrar(dias);
    function mudarQtd(n) {   // turmas podem ter quantos dias forem precisos (até 10)
      qtd = Math.min(10, Math.max(1, n));
      j.elemento.querySelector('#tu-qn').textContent = qtd + (qtd === 1 ? ' dia' : ' dias');
      cal.definirMax(qtd);
    }
    j.elemento.querySelector('[data-qmenos]').addEventListener('click', function () { mudarQtd(qtd - 1); });
    j.elemento.querySelector('[data-qmais]').addEventListener('click', function () { mudarQtd(qtd + 1); });
    // janela em etapas: Turma → Processo → Datas → Conferir (ao editar, abre direto no Conferir)
    var cp = j.elemento.querySelector('.janela-corpo'), k = [].slice.call(cp.children);
    var info = document.createElement('div'); info.className = 'card bloco';
    info.innerHTML = '<p style="margin:0 0 4px"><b>' + esc(e.nome_fantasia || '') + '</b> · ' + esc(p.vaga || '') + '</p><p class="dica" style="margin:0">' + esc(p.identificacao || '') + ' · os testes são os do processo e valem para todas as turmas dele.</p>';
    cp.insertBefore(info, k[1]);
    window.CF.etapas(j, [
      { nome: 'Turma', els: [k[0], k[3]], validar: function () { var v = parseInt(j.elemento.querySelector('#tu-vagas').value, 10); return !j.elemento.querySelector('#tu-nome').value.trim() ? 'Informe o nome da turma.' : (isNaN(v) || v < 1 || v > 60 ? 'Vagas entre 1 e 60.' : null); } },
      { nome: 'Processo', els: [info] },
      { nome: 'Datas', els: [k[1], k[2], k[4]], validar: function () { var c = cal.valor(); if (c.length !== qtd) return qtd === 1 ? 'Escolha o dia da turma.' : 'Escolha os ' + qtd + ' dias da turma.'; var r2 = c.filter(function (d) { var h = horas[d]; return h && (!h.inicio || !h.fim || h.fim <= h.inicio); })[0]; return r2 ? 'No dia ' + D.curta(r2) + ', o horário de fim precisa ser depois do início.' : null; } }
    ], function () {
      return [['Turma', esc(ui.maiusculas(j.elemento.querySelector('#tu-nome').value.trim())) + ' · ' + esc(j.elemento.querySelector('#tu-vagas').value) + ' vagas', 0],
        ['Processo', esc((e.nome_fantasia || '') + ' · ' + (p.vaga || '')), null],
        ['Datas', cal.valor().slice().sort().map(function (d) { var h = horas[d] || {}; return esc(D.curta(d) + ' (' + (h.inicio || '08:00') + ' – ' + (h.fim || '17:00') + ')'); }).join(' · '), 2],
        ['Agenda', 'vai para "Classificação Final · Turmas"', null]];
    }, { inicio: novo ? null : 'conferir' });
  }

  /* ---------- "+ Nova turma" (Cadastros › Turmas e atalhos): escolhe escola ou empresa e abre as etapas ---------- */
  window.CF.novaTurma = async function (ctx) {
    var ag, empresas;
    try { var r = await Promise.all([dados.agenda.carregarTudo(), dados.empresas.listar()]); ag = r[0]; empresas = r[1]; } catch (e) { erro(e); return; }
    var abertos = (ag.processos || []).filter(function (p) { return p.tipo !== 'escola' && (p.situacao === 'montagem' || p.situacao === 'andamento'); });
    var j = ui.janela({ titulo: 'Nova turma', largura: 560, confirmarDescarte: false,
      corpo: '<p class="dica" style="margin:0 0 12px">Para quem é esta turma?</p>' +
        '<button type="button" class="nt-op" data-nt="escola" style="--c:#2f6fd0"><span class="nt-ic">🎓</span><span><b>Profiling Escolas</b><small>Turma de alunos de escolas e CKs</small></span></button>' +
        '<button type="button" class="nt-op" data-nt="empresa" style="--c:#ee7330"><span class="nt-ic">🏢</span><span><b>Profiling Empresas</b><small>Turma de um processo seletivo de empresa</small></span></button>' +
        '<div id="nt-proc" style="display:none;margin-top:10px"><label class="campo"><span>Processo</span><select class="entrada" id="nt-sel">' +
        (abertos.length ? abertos.map(function (p) { var e = porId(empresas, p.empresa_id) || {}; return '<option value="' + p.id + '">' + esc((e.nome_fantasia || '') + ' · ' + p.vaga + ' · ' + (p.identificacao || '')) + '</option>'; }).join('') : '<option value="">Nenhum processo em montagem ou em andamento</option>') +
        '</select></label></div>',
      botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Continuar →', principal: true, aoClicar: function (f) {
        var tipo = (f.querySelector('.nt-op.on') || {}).getAttribute ? f.querySelector('.nt-op.on').getAttribute('data-nt') : null;
        if (!tipo) { ui.toast('Escolha para quem é a turma.', 'erro'); return false; }
        if (tipo === 'escola') { setTimeout(function () { novaTurmaEscola(ctx, ag); }, 30); return true; }
        var pid = f.querySelector('#nt-sel').value, p = porId(ag.processos, pid);
        if (!p) { ui.toast('Escolha o processo.', 'erro'); return false; }
        setTimeout(function () { formTurma(p, null, ag, empresas, function () { if (window.CF.app && window.CF.app.recarregar) window.CF.app.recarregar(); else window.dispatchEvent(new HashChangeEvent('hashchange')); }); }, 30);
        return true;
      } }] });
    j.elemento.querySelectorAll('.nt-op').forEach(function (b) { b.addEventListener('click', function () { j.elemento.querySelectorAll('.nt-op').forEach(function (x) { x.classList.toggle('on', x === b); }); j.elemento.querySelector('#nt-proc').style.display = b.getAttribute('data-nt') === 'empresa' ? '' : 'none'; }); });
  };

  /* ---------- Materiais do processo ---------- */
  function verMateriais(p, e, testesProc, b, turmas, ag) {
    var D = window.CF.datas, M = window.CF.materiais;
    var opcoes = turmas.map(function (t) { return { id: t.id, rotulo: t.nome + ' · ' + t.vagas + ' vagas', pessoas: t.vagas, turma: t.nome + ' · ' + t.vagas + ' vagas', data: D.listaDias(diasDaTurma(ag, t.id)) }; });
    opcoes.push({ id: 'ref', rotulo: 'Referência · 20 pessoas', pessoas: 0, turma: '', data: '' });
    var atual = opcoes[0];
    var j = ui.janela({ titulo: 'Materiais do processo', confirmarDescarte: false,
      corpo: '<div class="segmentos seg-turmas" role="group" aria-label="Turma">' + opcoes.map(function (o, i) { return '<button type="button" data-op="' + i + '" aria-pressed="' + (i === 0) + '">' + esc(o.rotulo) + '</button>'; }).join('') + '</div>' +
        '<div id="mt-aviso"></div><div id="mt-lista" class="mt-lista"></div>',
      botoes: [{ texto: 'Fechar', acao: 'fechar' }, { texto: '🖨 Imprimir lista', principal: true, aoClicar: function () {
        M.imprimir({ titulo: (e.nome_fantasia || '') + ' · ' + p.vaga, turma: atual.turma, data: atual.data, pessoas: atual.pessoas,
          grupos: M.lista(b, testesProc.map(function (pt) { return pt.teste_id; }), atual.pessoas) });
        return false;
      } }] });
    function desenhar() {
      var gl = M.lista(b, testesProc.map(function (pt) { return pt.teste_id; }), atual.pessoas);
      j.elemento.querySelector('#mt-aviso').innerHTML = '<div class="aviso aviso-info">' + ui.icone('alerta', 18) + '<span>' + esc(M.descricaoAjuste(atual.pessoas)) + '</span></div>';
      j.elemento.querySelector('#mt-lista').innerHTML = gl.map(function (g) {
        return '<div class="mt-grupo"><b>' + esc(g.teste) + ' <span class="selo-mod">' + esc(M.rotuloModalidade(g, atual.pessoas)) + '</span></b>' + g.itens.map(function (i) {
          return '<label class="mat-li mt-item"><span><input type="checkbox"> ' + esc(i.nome) + (i.obs ? ' <small class="dica">· ' + esc(i.obs) + '</small>' : '') + '</span><b>' + esc(M.fmtQtd(i.qtd) + ' ' + i.unidade) + '</b></label>';
        }).join('') + '</div>';
      }).join('');
    }
    j.elemento.querySelectorAll('[data-op]').forEach(function (bt) {
      bt.addEventListener('click', function () { atual = opcoes[+bt.getAttribute('data-op')]; j.elemento.querySelectorAll('[data-op]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === bt)); }); desenhar(); });
    });
    desenhar();
  }

  function verTestes(p, testesProc, b) {
    var linhas = testesProc.map(function (pt) {
      var t = porId(b.testes, pt.teste_id) || { nome: '(teste removido)' }, a = porId(b.areas, t.area_id);
      var n = b.criterios.filter(function (c) { return c.teste_id === t.id && c.competencia_id; }).length;
      return '<tr><td><b>' + esc(t.nome) + '</b>' + (pt.nivel ? ' <small class="dica">(' + esc(NIVEIS[pt.nivel]) + ')</small>' : '') + '</td><td>' + (a ? '<span class="tag-area">' + esc(a.nome) + '</span>' : ui.pill('sem área', 'off')) + '</td><td class="num">' + n + '</td></tr>';
    }).join('');
    ui.janela({ titulo: 'Testes do processo', confirmarDescarte: false,
      corpo: '<div class="tabela-card" style="padding:0"><table class="tabela"><thead><tr><th>Teste</th><th>Área</th><th>Competências</th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
        (p.situacao === 'montagem' ? '<p class="dica" style="margin:0">Enquanto o processo estiver em montagem, os testes seguem o Banco de testes. Ao iniciar, ficam guardados como estão.</p>' : '') });
  }

  /* ================================================================
     NOVO / EDITAR PROCESSO (4 passos)
     ================================================================ */
  /* ---------- Nova turma de profiling (escolas): tudo numa janela só ---------- */
  async function novaTurmaEscola(ctx, ag) {
    var D = window.CF.datas, r;
    try { r = await Promise.all([dados.banco.carregarTudo(), origensDados(), ag ? Promise.resolve(ag) : dados.agenda.carregarTudo()]); } catch (e) { erro(e); return; }
    var b = r[0], ori = r[1], agd = r[2], qtd = 1, horas = {}, origens = [], marc = {};
    var testes = (b.testes || []).filter(function (t) { return t.ativo !== false; }).sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); });
    var hoje = new Date(), ident = (hoje.getMonth() < 6 ? '1º' : '2º') + ' semestre ' + hoje.getFullYear();
    var opcoes = ori.escolas.filter(function (x) { return x.ativa !== false; }).map(function (x) { return ['e:' + x.id, x.nome, 'Escola']; })
      .concat(ori.cks.filter(function (x) { return x.ativa !== false; }).map(function (x) { return ['c:' + x.id, x.nome, 'CK']; }));
    var j = ui.janela({ titulo: 'Nova turma de profiling', largura: 820,
      corpo: '<div class="form-grade"><label class="campo" for="ne-nome"><span>Nome da turma <span class="obrig">*</span></span><input class="entrada" id="ne-nome" maxlength="60" placeholder="Ex.: TURMA 1 · ' + hoje.getFullYear() + '/' + (hoje.getMonth() < 6 ? 1 : 2) + '"></label>' +
          '<div class="campo"><span>Quantos dias?</span><div class="tu-qtd" role="group" aria-label="Quantos dias"><button type="button" class="btn btn-p" data-qmenos aria-label="Menos um dia">−</button><b id="ne-qn">1 dia</b><button type="button" class="btn btn-p" data-qmais aria-label="Mais um dia">+</button></div></div></div>' +
        '<div class="campo"><span>Origem dos alunos (escola e/ou CK) <span class="obrig">*</span></span>' + (opcoes.length ? '<div class="ne-ori">' + opcoes.map(function (o) { return '<label class="ne-chip"><input type="checkbox" data-ori="' + o[0] + '"> <span>' + esc(o[1]) + ' <small>' + o[2] + '</small></span></label>'; }).join('') + '</div>'
          : '<p class="dica" style="margin:0">Cadastre as escolas e CKs em Configurações › Escolas e CKs.</p>') + '</div>' +
        '<div class="campo"><span>Dias e horários <span class="obrig">*</span></span><div id="ne-cal" class="cal-escolha"></div><div id="ne-dias"></div></div>' +
        '<div class="campo"><span>Testes do banco <span class="obrig">*</span></span><small class="dica" style="margin:0 0 6px">A Entrevista Biográfica não vem marcada; a competência "Comportamento" dela vira a nota de comportamento no banco de talentos.</small>' +
          '<div class="ne-testes">' + testes.map(function (t) { return '<label class="ne-teste"><input type="checkbox" data-tst="' + t.id + '"> <span>' + esc(t.nome) + (t.codigo ? ' <small class="cod cod-teste">' + esc(t.codigo) + '</small>' : '') + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="form-grade"><label class="campo" for="ne-vagas"><span>Vagas (máx. alunos)</span><input class="entrada" id="ne-vagas" type="number" min="1" max="60" value="20"></label></div>',
      botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Criar turma', principal: true, aoClicar: async function (f) {
        var nome = ui.maiusculas(f.querySelector('#ne-nome').value.trim().replace(/\s+/g, ' ')), escolhidos = cal.valor(), vagas = parseInt(f.querySelector('#ne-vagas').value, 10);
        var tst = testes.filter(function (t) { return marc[t.id]; });
        if (!nome) { ui.toast('Informe o nome da turma.', 'erro'); return false; }
        if (!origens.length) { ui.toast('Escolha pelo menos uma escola ou CK.', 'erro'); return false; }
        if (escolhidos.length !== qtd) { ui.toast(qtd === 1 ? 'Escolha o dia da turma.' : 'Escolha os ' + qtd + ' dias da turma.', 'erro'); return false; }
        var diasH = escolhidos.map(function (d) { var h = horas[d] || { inicio: '08:00', fim: '12:00' }; return { data: d, inicio: h.inicio, fim: h.fim }; });
        var ruim = diasH.filter(function (d) { return !d.inicio || !d.fim || d.fim <= d.inicio; })[0];
        if (ruim) { ui.toast('No dia ' + D.curta(ruim.data) + ', o horário de fim precisa ser depois do início.', 'erro'); return false; }
        if (!tst.length) { ui.toast('Escolha pelo menos um teste.', 'erro'); return false; }
        if (isNaN(vagas) || vagas < 1 || vagas > 60) { ui.toast('Vagas entre 1 e 60.', 'erro'); return false; }
        if (window.CF.agendaG && !(await window.CF.agendaG.confirmarDias(escolhidos, espLista))) return false;
        var id;
        try {
          id = await dados.processos.salvar({ id: null, tipo: 'escola', empresa_id: null, vaga: nome, identificacao: ident, observacoes: null,
            origens: origens.map(function (k) { return k.charAt(0) === 'e' ? { escola_id: k.slice(2) } : { ck_id: k.slice(2) }; }),
            testes: tst.map(function (t) { return { teste_id: t.id, nivel: null }; }) });
        } catch (x) { erro(x); return false; }
        try {
          await dados.agenda.salvarTurma({ id: null, processo_id: id, nome: nome, vagas: vagas, dias: diasH });
          if (window.CF.agendaG) window.CF.agendaG.sincronizar(true);
          ui.toast('Turma de profiling criada: ' + D.listaDias(escolhidos) + '.', 'ok');
        } catch (x) { ui.toast('A turma de profiling foi criada, mas os dias não: ' + api.traduzErro(x) + ' Cadastre os dias no painel.', 'erro'); }
        window.location.hash = '#/processos/' + id; return true;
      } }]
    });
    var el = j.elemento;
    el.querySelectorAll('[data-ori]').forEach(function (c) { c.addEventListener('change', function () { var k = c.getAttribute('data-ori'); origens = origens.filter(function (x) { return x !== k; }); if (c.checked) origens.push(k); c.closest('label').classList.toggle('on', c.checked); }); });
    el.querySelectorAll('[data-tst]').forEach(function (c) { c.addEventListener('change', function () { marc[c.getAttribute('data-tst')] = c.checked; c.closest('label').classList.toggle('on', c.checked); }); });
    var boxD = el.querySelector('#ne-dias');
    function mostrar(l) {
      boxD.innerHTML = l.map(function (d, i) {
        var h = horas[d] || (horas[d] = { inicio: (horas[l[0]] || {}).inicio || '08:00', fim: (horas[l[0]] || {}).fim || '12:00' });
        return '<div class="tu-dia"><b>Dia ' + (i + 1) + '</b><span>' + esc(D.longa(d)) + '</span><input class="entrada" type="time" data-hi="' + d + '" value="' + h.inicio + '" aria-label="Início do dia ' + (i + 1) + '"><span>às</span><input class="entrada" type="time" data-hf="' + d + '" value="' + h.fim + '" aria-label="Fim do dia ' + (i + 1) + '"></div>';
      }).join('');
      boxD.querySelectorAll('[data-hi]').forEach(function (x) { x.addEventListener('change', function () { horas[x.getAttribute('data-hi')].inicio = x.value; }); });
      boxD.querySelectorAll('[data-hf]').forEach(function (x) { x.addEventListener('change', function () { horas[x.getAttribute('data-hf')].fim = x.value; }); });
    }
    var cal = window.CF.calendario.escolher(el.querySelector('#ne-cal'), { max: qtd, selecionados: [], ocupados: window.CF.agendaUtil.ocupados(agd, null), eventos: {}, aoMudar: mostrar });
    if (window.CF.agendaG) window.CF.agendaG.eventosGoogle().then(function (l) { if (l.length) cal.definirEventos(window.CF.agendaG.mapaEventos(l)); });
    var espLista = [];
    if (window.CF.agendaG) window.CF.agendaG.especiais().then(function (l) { espLista = l; if (l.length) cal.definirEspeciais(window.CF.agendaG.mapaEspeciais(l)); });
    function mudarQtd(n) { qtd = Math.min(10, Math.max(1, n)); el.querySelector('#ne-qn').textContent = qtd + (qtd === 1 ? ' dia' : ' dias'); cal.definirMax(qtd); }
    el.querySelector('[data-qmenos]').addEventListener('click', function () { mudarQtd(qtd - 1); });
    el.querySelector('[data-qmais]').addEventListener('click', function () { mudarQtd(qtd + 1); });
    // janela em etapas: Turma → Origem → Datas → Testes → Conferir
    var k = [].slice.call(el.querySelector('.janela-corpo').children);
    function nomeOri(key) { var o = opcoes.filter(function (x) { return x[0] === key; })[0]; return o ? o[1] + ' (' + o[2] + ')' : ''; }
    window.CF.etapas(j, [
      { nome: 'Turma', els: [k[0], k[4]], validar: function () { var v = parseInt(el.querySelector('#ne-vagas').value, 10); return !el.querySelector('#ne-nome').value.trim() ? 'Informe o nome da turma.' : (isNaN(v) || v < 1 || v > 60 ? 'Vagas entre 1 e 60.' : null); } },
      { nome: 'Origem', els: [k[1]], validar: function () { return origens.length ? null : 'Escolha pelo menos uma escola ou CK.'; } },
      { nome: 'Datas', els: [k[2]], validar: function () { var c = cal.valor(); if (c.length !== qtd) return qtd === 1 ? 'Escolha o dia da turma.' : 'Escolha os ' + qtd + ' dias da turma.'; var r2 = c.filter(function (d) { var h = horas[d]; return h && (!h.inicio || !h.fim || h.fim <= h.inicio); })[0]; return r2 ? 'No dia ' + D.curta(r2) + ', o horário de fim precisa ser depois do início.' : null; } },
      { nome: 'Testes', els: [k[3]], validar: function () { return testes.some(function (t) { return marc[t.id]; }) ? null : 'Escolha pelo menos um teste.'; } }
    ], function () {
      var tst = testes.filter(function (t) { return marc[t.id]; }), nTab = tst.filter(function (t) { return t.tablet; }).length;
      return [['Turma', esc(ui.maiusculas(el.querySelector('#ne-nome').value.trim())) + ' · ' + esc(el.querySelector('#ne-vagas').value) + ' vagas', 0],
        ['Origem', esc(origens.map(nomeOri).join(' · ')), 1],
        ['Datas', cal.valor().slice().sort().map(function (d) { var h = horas[d] || {}; return esc(D.curta(d) + ' (' + (h.inicio || '08:00') + ' – ' + (h.fim || '12:00') + ')'); }).join(' · '), 2],
        ['Testes', tst.length + ' teste' + (tst.length === 1 ? '' : 's') + (nTab ? ' · ' + nTab + ' no tablet' : ''), 3],
        ['Agenda', 'vai para "Classificação Final · Turmas"', null]];
    });
  }

  async function assistente(proc, passoInicial, ctx, testesAtuais, tipoNovo) {
    var r;
    var tipo = (proc && proc.tipo) || tipoNovo || 'empresa', escola = tipo === 'escola';
    try { r = await Promise.all([dados.empresas.listar(), dados.banco.carregarTudo(), dados.processos.modelos(), dados.config.carregar(), escola ? origensDados() : null,
      escola && proc ? window.CF.sb.from('processo_origens').select('escola_id,ck_id').eq('processo_id', proc.id).then(function (x) { return x.data || []; }) : []]); }
    catch (e) { erro(e); return; }
    var empresas = r[0], b = r[1], modelos = r[2], cfg = r[3], ori = r[4] || { escolas: [], cks: [] };
    var novo = !proc;
    var st = {
      empresa_id: proc ? proc.empresa_id : '', vaga: proc ? proc.vaga : '', identificacao: proc ? proc.identificacao : '',
      data_inicio: proc ? proc.data_inicio || '' : '', data_fim: proc ? proc.data_fim || '' : '', observacoes: proc ? proc.observacoes || '' : '',
      ap: proc ? Number(proc.corte_aprovado) : Number(cfg.corte_aprovado), bk: proc ? Number(proc.corte_backup) : Number(cfg.corte_backup),
      testes: {}, buscaT: '', origens: (r[5] || []).map(function (o) { return o.escola_id ? 'e:' + o.escola_id : 'c:' + o.ck_id; })
    };
    if (testesAtuais) testesAtuais.forEach(function (pt) { st.testes[pt.teste_id] = { nivel: pt.nivel || '' }; });
    else b.testes.filter(function (t) { return t.padrao && t.ativo; }).forEach(function (t) { st.testes[t.id] = { nivel: '' }; });
    var passo = passoInicial || 1;
    var NOMES = ['Dados', 'Testes', 'Notas de corte', 'Conferir'];
    var empresasOp = empresas.filter(function (x) { return x.ativa || x.id === st.empresa_id; }).sort(function (x, y) { return x.nome_fantasia.localeCompare(y.nome_fantasia, 'pt-BR'); });

    var j = ui.janela({
      titulo: escola ? (novo ? 'Nova turma de profiling' : 'Editar turma de profiling') : (novo ? 'Novo Profiling Empresa' : 'Editar Profiling Empresa'),
      corpo: '<div class="passos" id="w-passos"></div><div id="w-corpo"></div>',
      botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: '← Voltar', aoClicar: function () { if (!ler()) return false; passo--; desenhar(); return false; } },
               { texto: 'Continuar →', principal: true, aoClicar: function () { return avancar(); } }]
    });
    var el = j.elemento;
    el.querySelector('.janela').classList.add('janela-larga');
    var bts = el.querySelectorAll('.janela-pe .btn');
    var btVoltar = bts[1], btSeguir = bts[2];

    function areaNome(t) { var a = porId(b.areas, t.area_id); return a ? a.nome : 'Sem área'; }
    function escolhidos() { return b.testes.filter(function (t) { return st.testes[t.id]; }); }

    function desenhar() {
      var lt = el.querySelector('.lista-testes-proc'), rolagem = lt ? lt.scrollTop : 0;
      el.querySelector('#w-passos').innerHTML = NOMES.map(function (n, i) {
        var k = i + 1;
        return (i ? '<span class="passo-linha" aria-hidden="true"></span>' : '') + '<span class="passo' + (k < passo ? ' ok' : (k === passo ? ' on' : '')) + '"' + (k === passo ? ' aria-current="step"' : '') + '><span class="n">' + (k < passo ? '✓' : k) + '</span>' + esc(n) + '</span>';
      }).join('');
      btVoltar.classList.toggle('oculto', passo === 1);
      btSeguir.textContent = passo === 4 ? (novo ? 'Criar processo' : 'Salvar alterações') : 'Continuar →';
      var c = el.querySelector('#w-corpo');
      if (passo === 1 && escola) {
        var todasO = ori.escolas.filter(function (x) { return x.ativa !== false; }).map(function (x) { return { k: 'e:' + x.id, n: x.nome, t: 'Escola' }; })
          .concat(ori.cks.filter(function (x) { return x.ativa !== false; }).map(function (x) { return { k: 'c:' + x.id, n: x.nome, t: 'CK' }; }));
        c.innerHTML = '<div class="form-grade">' +
          '<label class="campo" for="w-vaga"><span>Nome da turma <span class="obrig">*</span></span><input class="entrada" id="w-vaga" maxlength="120" value="' + esc(st.vaga) + '" placeholder="Ex.: TURMA 1"></label>' +
          '<label class="campo" for="w-ident"><span>Identificação <span class="obrig">*</span></span><input class="entrada" id="w-ident" maxlength="80" value="' + esc(st.identificacao) + '" placeholder="Ex.: 2º semestre 2026"></label>' +
          '<div class="campo largo"><span>Origem dos alunos <span class="obrig">*</span></span><div class="chips-o" id="w-ori">' + (todasO.length ? todasO.map(function (o) {
            return '<label class="chip-o"><input type="checkbox" value="' + o.k + '"' + (st.origens.indexOf(o.k) >= 0 ? ' checked' : '') + '><span>' + esc(o.n) + ' <small>' + o.t + '</small></span></label>'; }).join('')
            : '<small class="dica">Nenhuma escola ou CK cadastrada. Cadastre em Configurações › Escolas e CKs.</small>') + '</div><small class="dica">Uma ou mais escolas e/ou CKs.</small></div>' +
          '<label class="campo largo" for="w-obs"><span>Observações</span><textarea class="entrada" id="w-obs" rows="2" maxlength="1000">' + esc(st.observacoes) + '</textarea></label></div>' +
          '<p class="dica" style="margin:0">Depois de criar, cadastre a turma (dias e horários) e os alunos no painel.</p>';
      } else if (passo === 1) {
        c.innerHTML = '<div class="form-grade">' +
          '<label class="campo largo" for="w-emp"><span>Empresa <span class="obrig">*</span></span><select class="entrada" id="w-emp"><option value="">Escolha a empresa…</option>' +
            empresasOp.map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.empresa_id ? ' selected' : '') + '>' + esc(x.nome_fantasia) + '</option>'; }).join('') + '</select>' +
            (empresasOp.length ? '' : '<small class="dica">Nenhuma empresa ativa. Cadastre em Configurações → Empresas.</small>') + '</label>' +
          '<label class="campo" for="w-vaga"><span>Vaga <span class="obrig">*</span></span><input class="entrada" id="w-vaga" maxlength="120" list="w-vagas" value="' + esc(st.vaga) + '" placeholder="Escolha da lista ou digite"><datalist id="w-vagas"></datalist>' +
            '<small class="dica" id="w-vaga-dica"></small><label class="marca oculto" id="w-vaga-salvar-l" style="margin-top:6px"><input type="checkbox" id="w-vaga-salvar" checked> <span>Guardar esta vaga no cadastro da empresa</span></label></label>' +
          '<label class="campo" for="w-ident"><span>Identificação <span class="obrig">*</span></span><input class="entrada" id="w-ident" maxlength="80" value="' + esc(st.identificacao) + '" placeholder="Ex.: 2º semestre 2026"></label>' +

          '<label class="campo largo" for="w-obs"><span>Observações</span><textarea class="entrada" id="w-obs" rows="2" maxlength="1000">' + esc(st.observacoes) + '</textarea></label></div>' +
          '<p class="dica" style="margin:0">O período do processo vem das datas das turmas.</p>';
        (function () {
          var selE = c.querySelector('#w-emp'), inp = c.querySelector('#w-vaga'), dl = c.querySelector('#w-vagas'), dica = c.querySelector('#w-vaga-dica'), lSalvar = c.querySelector('#w-vaga-salvar-l'), vagasE = [];
          var TUR = { manha: 'manhã', tarde: 'tarde', noite: 'noite', integral: 'integral' };
          async function carregarVagas() {
            vagasE = []; dl.innerHTML = ''; dica.textContent = '';
            if (!selE.value) { verNova(); return; }
            var r = await window.CF.sb.from('empresa_vagas').select('nome,turno,ativa').eq('empresa_id', selE.value).eq('ativa', true).order('nome');
            vagasE = (r && r.data) || [];
            dl.innerHTML = vagasE.map(function (v) { return '<option value="' + esc(v.nome) + '">' + esc(v.turno ? TUR[v.turno] : '') + '</option>'; }).join('');
            dica.textContent = vagasE.length ? vagasE.length + ' vaga(s) cadastrada(s) nesta empresa: toque no campo para escolher.' : 'Esta empresa ainda não tem vagas cadastradas.';
            verNova();
          }
          function verNova() { var t = ui.normalizar(inp.value.trim()); lSalvar.classList.toggle('oculto', !selE.value || !t || vagasE.some(function (v) { return ui.normalizar(v.nome) === t; })); }
          selE.addEventListener('change', carregarVagas); inp.addEventListener('input', verNova);
          st._vagaNova = function () { return !lSalvar.classList.contains('oculto') && c.querySelector('#w-vaga-salvar').checked; };
          carregarVagas();
        })();
      } else if (passo === 2) {
        var grupos = b.areas.filter(function (a) { return a.ativa; }).sort(function (x, y) { return x.ordem - y.ordem; }).map(function (a) { return { nome: a.nome, testes: b.testes.filter(function (t) { return t.area_id === a.id; }) }; });
        grupos.push({ nome: 'Sem área', testes: b.testes.filter(function (t) { return !t.area_id; }) });
        c.innerHTML = (modelos.length ? '<div class="modelo-linha"><label class="campo" for="w-modelo"><span>Começar por um modelo</span><select class="entrada" id="w-modelo"><option value="">Escolha um modelo…</option>' +
            modelos.map(function (m) { return '<option value="' + m.id + '">' + esc(m.nome) + ' (' + m.testes.length + ' testes)</option>'; }).join('') + '</select></label><button type="button" class="btn" id="w-aplicar">Aplicar modelo</button></div>' : '') +
          '<div class="barra"><label class="busca">' + ui.icone('busca', 17) + '<span class="sr">Buscar teste</span><input type="search" id="w-busca" placeholder="Buscar teste ou código" value="' + esc(st.buscaT) + '"></label><span class="dica" id="w-resumo"></span></div>' +
          '<div class="lista-testes-proc">' + grupos.map(function (g) {
            var ts = g.testes.filter(function (t) { return (t.ativo || st.testes[t.id]) && (!st.buscaT || ui.normalizar(t.nome + ' ' + (t.codigo || '')).indexOf(st.buscaT) >= 0); }).sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); });
            return ts.length ? '<div class="grupo-teste"><span class="lbl">' + esc(g.nome) + '</span><div class="testes-op">' + ts.map(function (t) {
              var on = !!st.testes[t.id];
              var semComp = !b.criterios.some(function (x) { return x.teste_id === t.id && x.competencia_id; });
              var ms = on ? window.CF.materiais.lista(b, [t.id], 0)[0] : null;
              return '<label class="teste-op' + (on ? ' on' : '') + '"><input type="checkbox" data-teste="' + t.id + '"' + (on ? ' checked' : '') + '><span>' + esc(t.nome) + (t.codigo ? ' <small class="cod cod-teste">' + esc(t.codigo) + '</small>' : '') + (t.padrao ? ' <small class="dica">(padrão)</small>' : '') + (semComp ? ' <small class="alerta-txt" title="Teste sem competências">sem competências</small>' : '') +
                (ms ? '<small class="mat-resumo">🧰 ' + esc(ms.itens.map(function (i) { return i.nome + ' ' + window.CF.materiais.fmtQtd(i.qtd); }).join(' · ')) + '</small>' : '') + '</span>' +
                (t.tem_nivel && on ? '<select class="entrada sel-nivel" data-nivel="' + t.id + '" aria-label="Nível de ' + esc(t.nome) + '"><option value="">Nível…</option>' +
                  Object.keys(NIVEIS).map(function (k) { return '<option value="' + k + '"' + (st.testes[t.id].nivel === k ? ' selected' : '') + '>' + NIVEIS[k] + '</option>'; }).join('') + '</select>' : '') + '</label>';
            }).join('') + '</div></div>' : '';
          }).join('') + '</div>' +
          '<div class="aviso aviso-info">' + ui.icone('alerta', 18) + '<span>Escolha os testes deste processo. Ao <b>iniciar</b> o processo, a lista de testes e as competências de cada um ficam guardadas: mudanças futuras no Banco de testes não alteram este processo.</span></div>';
        resumoTestes();
        var lt2 = c.querySelector('.lista-testes-proc'); if (lt2) lt2.scrollTop = rolagem;
        c.querySelectorAll('[data-teste]').forEach(function (x) {
          x.addEventListener('change', function () {
            var tid = x.getAttribute('data-teste');
            if (x.checked) st.testes[tid] = { nivel: '' }; else delete st.testes[tid];
            desenhar();
          });
        });
        c.querySelectorAll('[data-nivel]').forEach(function (x) { x.addEventListener('change', function () { st.testes[x.getAttribute('data-nivel')].nivel = x.value; }); });
        var bb = c.querySelector('#w-busca');
        bb.addEventListener('input', function () { st.buscaT = ui.normalizar(bb.value); var pos = bb.selectionStart; desenhar(); var n = el.querySelector('#w-busca'); n.focus(); n.setSelectionRange(pos, pos); });
        var ap = c.querySelector('#w-aplicar');
        if (ap) ap.addEventListener('click', function () {
          var m = porId(modelos, c.querySelector('#w-modelo').value);
          if (!m) { ui.toast('Escolha um modelo.', 'erro'); return; }
          m.testes.forEach(function (tid) { var t = porId(b.testes, tid); if (t && t.ativo && !st.testes[tid]) st.testes[tid] = { nivel: '' }; });
          ui.toast('Modelo aplicado: ' + m.nome + '.', 'ok'); desenhar();
        });
      } else if (passo === 3) {
        c.innerHTML = '<div class="form-grade"><label class="campo" for="w-ap"><span>Aprovado a partir de</span><input class="entrada entrada-grande" id="w-ap" inputmode="decimal" value="' + fmtNota(st.ap) + '"></label>' +
          '<label class="campo" for="w-bk"><span>Backup a partir de</span><input class="entrada entrada-grande" id="w-bk" inputmode="decimal" value="' + fmtNota(st.bk) + '"></label></div><div id="w-regua"></div>' +
          '<div class="botoes-fim" style="justify-content:space-between"><span class="dica">Valores copiados das Configurações (' + fmtNota(cfg.corte_aprovado) + ' e ' + fmtNota(cfg.corte_backup) + '). Só valem para este processo.</span>' +
          '<button type="button" class="btn btn-p" id="w-padrao">Usar os padrões</button></div>';
        var a1 = c.querySelector('#w-ap'), k1 = c.querySelector('#w-bk');
        var regua = function () { window.CF.desenharRegua(c.querySelector('#w-regua'), numero(a1.value), numero(k1.value)); };
        a1.addEventListener('input', regua); k1.addEventListener('input', regua);
        c.querySelector('#w-padrao').addEventListener('click', function () { a1.value = fmtNota(cfg.corte_aprovado); k1.value = fmtNota(cfg.corte_backup); regua(); });
        regua();
      } else {
        var e = porId(empresas, st.empresa_id) || {};
        var ts = escolhidos(), semComp = ts.filter(function (t) { return !b.criterios.some(function (x) { return x.teste_id === t.id && x.competencia_id; }); });
        var porArea = {}; ts.forEach(function (t) { var n = areaNome(t); porArea[n] = (porArea[n] || 0) + 1; });
        c.innerHTML = '<dl class="conferir">' +
          '<dt>Empresa</dt><dd>' + esc(e.nome_fantasia || '') + '</dd><dt>Vaga</dt><dd>' + esc(st.vaga) + '</dd><dt>Identificação</dt><dd>' + esc(st.identificacao) + '</dd>' +
          '<dt>Testes</dt><dd>' + ts.length + ' · ' + esc(Object.keys(porArea).map(function (k) { return k + ' ' + porArea[k]; }).join(' · ')) + '</dd>' +
          '<dt>Notas de corte</dt><dd>Aprovado a partir de ' + fmtNota(st.ap) + ' · Backup a partir de ' + fmtNota(st.bk) + '</dd></dl>' +
          (semComp.length ? '<div class="aviso aviso-info">' + ui.icone('alerta', 18) + '<span>' + semComp.length + ' teste(s) sem competências não vão contar na nota: ' + esc(semComp.map(function (t) { return t.nome; }).join(', ')) + '.</span></div>' : '') +
          '<p class="dica" style="margin:0">O processo fica <b>em montagem</b>. Turmas e jovens são adicionados no painel do processo.</p>';
      }
      var foco = el.querySelector('#w-corpo input, #w-corpo select'); if (foco && passo !== 2) foco.focus();
    }
    function resumoTestes() {
      var ts = escolhidos(), areas = {};
      ts.forEach(function (t) { if (t.area_id) areas[t.area_id] = 1; });
      var r2 = el.querySelector('#w-resumo'); if (r2) r2.textContent = ts.length + ' teste(s) escolhido(s) · ' + Object.keys(areas).length + ' área(s) no radar';
    }
    // Lê os campos do passo atual e valida
    function ler() {
      var c = el.querySelector('#w-corpo');
      if (passo === 1 && escola) {
        st.vaga = c.querySelector('#w-vaga').value.trim().replace(/\s+/g, ' ');
        st.identificacao = c.querySelector('#w-ident').value.trim().replace(/\s+/g, ' ');
        st.observacoes = c.querySelector('#w-obs').value.trim();
        st.origens = Array.prototype.map.call(c.querySelectorAll('#w-ori input:checked'), function (x) { return x.value; });
      } else if (passo === 1) {
        st.empresa_id = c.querySelector('#w-emp').value; st.vaga = c.querySelector('#w-vaga').value.trim().replace(/\s+/g, ' ');
        if (st._vagaNova && st._vagaNova() && st.empresa_id && st.vaga && window.CF.perm.pode('config_empresas')) {   // guarda a vaga nova na empresa
          window.CF.sb.from('empresa_vagas').upsert({ empresa_id: st.empresa_id, nome: ui.maiusculas(st.vaga) }, { onConflict: 'empresa_id,nome', ignoreDuplicates: true }).then(function () {}, function () {});
        }
        st.identificacao = c.querySelector('#w-ident').value.trim().replace(/\s+/g, ' '); 
        st.observacoes = c.querySelector('#w-obs').value.trim();
      }
      if (passo === 3) { st.ap = numero(c.querySelector('#w-ap').value); st.bk = numero(c.querySelector('#w-bk').value); }
      return true;
    }
    function validar() {
      if (passo === 1 && escola) {
        if (!st.vaga) { ui.toast('Informe o nome da turma.', 'erro'); return false; }
        if (!st.identificacao) { ui.toast('Informe a identificação (ex.: 2º semestre 2026).', 'erro'); return false; }
        if (!st.origens.length) { ui.toast('Escolha pelo menos uma escola ou CK.', 'erro'); return false; }
      } else if (passo === 1) {
        if (!st.empresa_id) { ui.toast('Escolha a empresa.', 'erro'); return false; }
        if (!st.vaga) { ui.toast('Informe a vaga.', 'erro'); return false; }
        if (!st.identificacao) { ui.toast('Informe a identificação (ex.: 2º semestre 2026).', 'erro'); return false; }
      }
      if (passo === 2) {
        var ts = escolhidos();
        if (!ts.length) { ui.toast('Escolha pelo menos um teste.', 'erro'); return false; }
        var semNivel = ts.filter(function (t) { return t.tem_nivel && !st.testes[t.id].nivel; });
        if (semNivel.length) { ui.toast('Escolha o nível de "' + semNivel[0].nome + '".', 'erro'); return false; }
      }
      if (passo === 3) {
        if (st.ap == null || st.bk == null || st.ap < 1 || st.ap > 5 || st.bk < 1 || st.bk > 5) { ui.toast('Use notas de corte entre 1 e 5.', 'erro'); return false; }
        if (st.bk > st.ap) { ui.toast('O backup precisa ser menor ou igual ao aprovado.', 'erro'); return false; }
      }
      return true;
    }
    async function avancar() {
      ler(); if (!validar()) return false;
      if (passo < 4) { passo++; desenhar(); return false; }
      var ordem = b.testes.slice().sort(function (x, y) { return (x.padrao === y.padrao ? 0 : (x.padrao ? -1 : 1)) || areaNome(x).localeCompare(areaNome(y), 'pt-BR') || x.nome.localeCompare(y.nome, 'pt-BR'); });
      var payload = { id: proc ? proc.id : null, tipo: tipo, empresa_id: escola ? null : st.empresa_id,
        origens: escola ? st.origens.map(function (k) { return k.charAt(0) === 'e' ? { escola_id: k.slice(2) } : { ck_id: k.slice(2) }; }) : [], vaga: st.vaga, identificacao: st.identificacao, data_inicio: st.data_inicio || null, data_fim: st.data_fim || null,
        observacoes: st.observacoes || null, corte_aprovado: st.ap, corte_backup: st.bk,
        testes: ordem.filter(function (t) { return st.testes[t.id]; }).map(function (t) { return { teste_id: t.id, nivel: st.testes[t.id].nivel || null }; }) };
      return ui.executar(btSeguir, 'Salvando…', async function () {
        try {
          var id = await dados.processos.salvar(payload);
          ui.toast(escola ? (novo ? 'Turma de profiling criada.' : 'Turma de profiling atualizada.') : (novo ? 'Processo criado.' : 'Processo atualizado.'), 'ok');
          if (window.location.hash === '#/processos/' + id) window.dispatchEvent(new HashChangeEvent('hashchange')); else window.location.hash = '#/processos/' + id;
          return true;
        } catch (x) { erro(x); return false; }
      });
    }
    desenhar();
  }
})();
