/* =====================================================================
   Classificação Final · voo.js (4.33.0)
   Processo em 6 etapas (Turma, Testes, Aplicação, Notas, Classificação,
   Entrega) com o que falta em cada uma, e o PLANO DE VOO: data prevista
   e realizada de cada etapa (tabela processo_plano · SQL fase6_41).
   A empresa vê só as etapas e as datas previstas (portal_plano_voo).
   ===================================================================== */
(function () {
  'use strict';
  var ui = window.CF.ui, esc = ui.esc, sb = window.CF.sb;
  function q(p) { return p.then(function (r) { if (r && r.error) throw r.error; return r ? r.data : null; }); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hoje() { return iso(new Date()); }
  function soma(ds, n) { if (!ds) return null; var d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function dm(ds) { return ds ? ds.slice(8, 10) + '/' + ds.slice(5, 7) : '—'; }
  function dias(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  var ETAPAS = [['turma', 'Turma', 'turma e jovens'], ['testes', 'Testes', 'escolher'], ['aplicacao', 'Aplicação', 'dia da turma'], ['notas', 'Notas', 'lançar e conferir'], ['classificacao', 'Classificação', 'consolidar'], ['entrega', 'Entrega', 'PDF e portal']];
  var NOMES = {}; ETAPAS.forEach(function (e) { NOMES[e[0]] = e[1]; });

  // d = { p, turmas, diasTurma(tid), jovensP, incompletosJ, testesProc, faltam (notas), admin, ESC }
  function estado(d) {
    var p = d.p, sit = p.situacao, prim = null, ult = null, h = hoje();
    d.turmas.forEach(function (t) { var ds = d.diasTurma(t.id); if (!ds.length) return; if (!prim || ds[0] < prim) prim = ds[0]; if (!ult || ds[ds.length - 1] > ult) ult = ds[ds.length - 1]; });
    var iniciado = sit !== 'montagem', fechou = sit === 'revisao' || sit === 'liberado';
    var ck = {
      turma: [[d.turmas.length > 0, d.turmas.length ? d.turmas.length + ' turma(s) criada(s)' : 'Criar a turma (datas e horário)'],
              [d.jovensP.length > 0, d.jovensP.length ? d.jovensP.length + ' jovem(ns) na turma' : 'Cadastrar ou importar os jovens'],
              [d.jovensP.length > 0 && !d.incompletosJ, d.incompletosJ ? d.incompletosJ + ' cadastro(s) com foto ou termo pendente' : 'Cadastros completos (foto e termo)', true]],
      testes: [[d.testesProc.length > 0, d.testesProc.length ? d.testesProc.length + ' teste(s) escolhido(s)' : 'Escolher pelo menos 1 teste'],
               [p.corte_aprovado != null, 'Notas de corte definidas'],
               [iniciado, iniciado ? 'Processo iniciado' : 'Iniciar o processo (trava os testes e a lista de jovens)']],
      aplicacao: [[!!prim, prim ? 'Turma marcada para ' + dm(prim) + (ult && ult !== prim ? ' a ' + dm(ult) : '') : 'Sem data marcada'],
                  [iniciado, 'Processo iniciado (tablets recebem os testes)'],
                  [!!ult && ult < h, ult && ult < h ? 'Dia(s) da turma concluído(s)' : 'Aplicar os testes no dia da turma']],
      notas: [[!!ult && ult < h, 'Turma aplicada'], [d.faltam === 0 && !!ult && ult < h, d.faltam ? d.faltam + ' nota(s) faltando' : 'Todas as notas lançadas'], [fechou, fechou ? 'Enviado para revisão' : 'Enviar para revisão']],
      classificacao: [[fechou, 'Notas conferidas'], [fechou, 'Classificação consolidada'], [sit === 'liberado', sit === 'liberado' ? 'Revisada e liberada' : 'Revisar e liberar']],
      entrega: [[sit === 'liberado', 'Resultado no portal da empresa'], [sit === 'liberado', 'PDF do processo disponível']]
    };
    var feita = {}; ETAPAS.forEach(function (e) { feita[e[0]] = ck[e[0]].every(function (c) { return c[0] || c[2]; }); });
    var atual = (ETAPAS.filter(function (e) { return !feita[e[0]]; })[0] || [null])[0];
    return { ck: ck, feita: feita, atual: atual, prim: prim, ult: ult };
  }
  function sugestao(et, s) {   // datas previstas sugeridas a partir dos dias da turma
    var a = s.prim, b = s.ult || s.prim; if (!a) return null;
    return { turma: soma(a, -5), testes: soma(a, -3), aplicacao: b, notas: soma(b, 1), classificacao: soma(b, 3), entrega: soma(b, 6) }[et];
  }
  function links(d) {
    var p = d.p, t0 = d.turmas[0];
    return { turma: '#/processos/' + p.id + '/jovens', testes: null, aplicacao: t0 ? '#/avaliar/' + t0.id : null, notas: t0 ? '#/avaliar/' + t0.id + '/notas' : null,
             classificacao: '#/processos/' + p.id + '/classificacao', entrega: d.ESC ? '#/processos/' + p.id + '/classificacao' : '#/processos/' + p.id + '/revisao' };
  }

  async function render(box, d) {
    var s = estado(d), plano = {}, podeEd = d.admin;
    try { (await q(sb.from('processo_plano').select('etapa, prevista, realizada').eq('processo_id', d.p.id)) || []).forEach(function (r) { plano[r.etapa] = r; }); }
    catch (e) { plano = null; }
    // primeira vez: grava as datas sugeridas como previstas (a empresa vê no portal)
    if (plano && podeEd && s.prim && !Object.keys(plano).length) {
      var ini = ETAPAS.map(function (e) { var pv = sugestao(e[0], s), r = { processo_id: d.p.id, etapa: e[0], prevista: pv, realizada: s.feita[e[0]] ? (e[0] === 'aplicacao' && s.ult ? s.ult : pv) : null }; plano[e[0]] = r; return r; });   // 4.33.1: etapas já concluídas usam a data prevista (sem atraso falso)
      try { await q(sb.from('processo_plano').upsert(ini, { onConflict: 'processo_id,etapa' })); } catch (e) {}
    }
    // marca a data realizada na primeira vez que a etapa aparece concluída
    if (plano && podeEd) {
      var novos = ETAPAS.filter(function (e) { return s.feita[e[0]] && !(plano[e[0]] && plano[e[0]].realizada); }).map(function (e) {
        var r = { processo_id: d.p.id, etapa: e[0], realizada: hoje(), prevista: (plano[e[0]] && plano[e[0]].prevista) || sugestao(e[0], s) }; plano[e[0]] = r; return r; });
      if (novos.length) q(sb.from('processo_plano').upsert(novos, { onConflict: 'processo_id,etapa' })).catch(function () {});
    }
    var sel = s.atual || 'entrega', lk = links(d), h = hoje();
    function info(k) {   // situação e datas de uma etapa
      var pl = (plano && plano[k]) || {}, prev = pl.prevista || sugestao(k, s), real = pl.realizada, fe = s.feita[k];
      var st = fe ? (prev && real && real > prev ? ['f', 'feito ' + dm(real) + ' (+' + dias(prev, real) + ')'] : ['f', 'feito ' + dm(real || prev)]) : (k === s.atual ? (plano && prev && prev < h ? ['a', 'atrasada ' + dias(prev, h) + ' dia' + (dias(prev, h) > 1 ? 's' : '')] : ['a', 'em andamento']) : ['p', 'aguardando']);
      return { prev: prev, real: real, st: st };
    }
    var nFeitas = ETAPAS.filter(function (e) { return s.feita[e[0]]; }).length;
    var atrasoAtual = 0; if (plano && s.atual) { var pa = (plano[s.atual] || {}).prevista; if (pa && pa < h) atrasoAtual = dias(pa, h); }
    var entregaPrev = ((plano || {}).entrega || {}).prevista || sugestao('entrega', s);
    var iAtual = s.atual ? ETAPAS.map(function (e) { return e[0]; }).indexOf(s.atual) : 6, nIt = 7;
    var pct = ((iAtual + 0.5) / nIt * 100).toFixed(2);
    box.innerHTML =
      '<nav class="fb7" aria-label="Etapas do processo"><div class="fb7-sp" style="--p:' + pct + '%"></div>' + ETAPAS.map(function (e, i) {
        var c = s.feita[e[0]] ? 'f' : e[0] === s.atual ? 'a' : 'p', x = info(e[0]);
        return '<button type="button" class="fb7-it ' + c + (i % 2 ? ' dn' : ' up') + (e[0] === sel ? ' sel' : '') + '" data-et="' + e[0] + '" style="left:' + ((i + 0.5) / nIt * 100).toFixed(2) + '%"><i class="fb7-r"></i>' +
          '<span class="fb7-l"><b>' + e[1] + '</b><small>' + e[2] + '</small>' + (plano ? '<small class="fb7-d"><span>prev. ' + dm(x.prev) + '</span> <em class="' + x.st[0] + '">' + x.st[1] + '</em></small>' : '') + '</span>' +
          '<span class="fb7-c">' + (s.feita[e[0]] ? '✓' : i + 1) + '</span></button>';
      }).join('') + '<a class="fb7-it ac up" href="#/acompanhamento" style="left:' + (6.5 / nIt * 100).toFixed(2) + '%"><i class="fb7-r"></i><span class="fb7-l"><b>Acompanhamento</b><small>1 ano</small></span><span class="fb7-c">7</span></a></nav>' +
      '<div class="et6-g"><section class="card et6-ck" id="et6-ck"></section>' +
      '<section class="card pv pv2" id="pv"><small class="e3-k">PLANO DE VOO</small>' +
        (plano ? '<div class="pv-k"><div><b>' + nFeitas + '/6</b><span>etapas concluídas</span></div><div><b' + (atrasoAtual ? ' class="al"' : '') + '>' + (atrasoAtual ? '+' + atrasoAtual + ' dia' + (atrasoAtual > 1 ? 's' : '') : '0') + '</b><span>atraso atual' + (atrasoAtual ? ' (' + NOMES[s.atual] + ')' : '') + '</span></div><div><b>' + dm(entregaPrev) + '</b><span>entrega prevista</span></div></div>' +
          (podeEd ? '<button type="button" class="btn" id="pv-aj">📅 Ajustar datas</button>' : '')
          : '<p class="dica">Para usar o plano de voo, rode o SQL fase6_41_plano_de_voo.sql no Supabase.</p>') + '</section></div>';
    function ajustar() {   // datas previstas e realizadas de cada etapa
      var j = ui.janela({ titulo: 'Plano de voo · ajustar datas', largura: 620,
        corpo: '<p class="dica">A prevista é o que foi combinado (a empresa vê no portal). A realizada é marcada sozinha quando a etapa fica completa; corrija aqui se precisar.</p>' +
          '<div class="pv-aj"><span></span><b>Prevista</b><b>Realizada</b>' + ETAPAS.map(function (e, i) { var x = info(e[0]);
            return '<span>' + (i + 1) + ' · ' + e[1] + '</span><input type="date" class="entrada" data-p="' + e[0] + '" value="' + (x.prev || '') + '"><input type="date" class="entrada" data-r="' + e[0] + '" value="' + (x.real || '') + '">'; }).join('') + '</div>',
        botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Salvar datas', principal: true, aoClicar: async function (jf) {
          var linhas = ETAPAS.map(function (e) { return { processo_id: d.p.id, etapa: e[0], prevista: jf.querySelector('[data-p="' + e[0] + '"]').value || null, realizada: jf.querySelector('[data-r="' + e[0] + '"]').value || null }; });
          try { await q(sb.from('processo_plano').upsert(linhas, { onConflict: 'processo_id,etapa' })); ui.toast('Plano de voo salvo.', 'ok'); render(box, d); return true; }
          catch (e) { ui.toast(window.CF.api.traduzErro(e), 'erro'); return false; }
        } }] });
      return j;
    }
    function mostrar(k) {
      sel = k; box.querySelectorAll('[data-et]').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-et') === k); });
      var i = ETAPAS.map(function (e) { return e[0]; }).indexOf(k), it = s.ck[k], prox = ETAPAS[i + 1];
      box.querySelector('#et6-ck').innerHTML = '<small class="e3-k">ETAPA ' + (i + 1) + ' DE 6' + (s.feita[k] ? ' · CONCLUÍDA' : k === s.atual ? ' · AGORA' : '') + '</small><h2>' + ETAPAS[i][1] + '</h2>' +
        '<ul class="et6-l">' + it.map(function (c) { return '<li class="' + (c[0] ? 'ok' : c[2] ? 'al' : '') + '"><span>' + (c[0] ? '✓' : c[2] ? '!' : '•') + '</span>' + esc(c[1]) + '</li>'; }).join('') + '</ul>' +
        '<div class="et6-b">' + (i > 0 ? '<button type="button" class="btn btn-p" data-ir="' + ETAPAS[i - 1][0] + '">← ' + ETAPAS[i - 1][1] + '</button>' : '') +
          (k === 'testes' ? '<button type="button" class="btn btn-p btn-pri" data-vtestes>Ver os testes</button>' : lk[k] ? '<a class="btn btn-p btn-pri" href="' + lk[k] + '">Abrir ' + ETAPAS[i][1].toLowerCase() + ' ›</a>' : '') +
          (prox ? '<button type="button" class="btn btn-p" data-ir="' + prox[0] + '">' + prox[1] + ' →</button>' : '') + '</div>';
      box.querySelectorAll('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { mostrar(b.getAttribute('data-ir')); }); });
      var vt = box.querySelector('[data-vtestes]'); if (vt) vt.addEventListener('click', function () { var b2 = document.getElementById('p-ver-testes'); if (b2) b2.click(); });
    }
    box.querySelectorAll('[data-et]').forEach(function (b) { b.addEventListener('click', function () { mostrar(b.getAttribute('data-et')); }); });
    var bAj = box.querySelector('#pv-aj'); if (bAj) bAj.addEventListener('click', ajustar);
    mostrar(sel);
    return s;
  }

  // Torre de controle: etapas atrasadas de todos os processos abertos (usa só o que foi salvo no plano)
  async function atrasadas() {
    try {
      var rs = await q(sb.from('processo_plano').select('processo_id, etapa, prevista, realizada').is('realizada', null).lt('prevista', hoje()));
      return (rs || []).map(function (r) { return { processo_id: r.processo_id, etapa: NOMES[r.etapa] || r.etapa, prevista: r.prevista, dias: dias(r.prevista, hoje()) }; });
    } catch (e) { return []; }
  }
  // Portal: plano de voo só leitura (sem atrasos)
  async function portal(box) {
    var rs; try { rs = await q(sb.rpc('portal_plano_voo')); } catch (e) { box.innerHTML = ''; return; }
    if (!rs || !rs.length) { box.innerHTML = ''; return; }
    var porP = {}; rs.forEach(function (r) { (porP[r.processo_id] = porP[r.processo_id] || { r: r, et: {} }).et[r.etapa] = r; });
    box.innerHTML = Object.keys(porP).map(function (pid) {
      var x = porP[pid], fe = ETAPAS.filter(function (e) { return (x.et[e[0]] || {}).concluida; }).length, prox = ETAPAS.filter(function (e) { return !(x.et[e[0]] || {}).concluida; })[0];
      return '<section class="card pv pv-portal"><div class="pv-cab"><div><small class="e3-k">PLANO DE VOO · ' + esc(x.r.identificacao || '') + '</small><h2>' + esc(x.r.vaga || 'Processo') + '</h2></div><span class="pv-tag">' + fe + '/6 etapas</span></div>' +
        '<div class="pv-k"><div><b>' + (prox ? prox[1] : 'Concluído') + '</b><span>etapa atual</span></div><div><b>' + dm((x.et.entrega || {}).prevista) + '</b><span>entrega prevista</span></div></div>' +
        ETAPAS.map(function (e, i) { var r = x.et[e[0]] || {}; return '<div class="pv-l ' + (r.concluida ? 'f' : prox && prox[0] === e[0] ? 'a' : '') + '"><span class="pv-b"></span><div class="pv-n"><b>' + (i + 1) + ' · ' + e[1] + '</b><small>' + e[2] + '</small></div><div class="pv-d">' + dm(r.prevista) + '</div><span class="pv-s ' + (r.concluida ? 'ok' : prox && prox[0] === e[0] ? 'and' : 'ag') + '">' + (r.concluida ? '✓ concluída' : prox && prox[0] === e[0] ? '● em andamento' : 'aguardando') + '</span></div>'; }).join('') + '</section>';
    }).join('');
  }
  window.CF.voo = { render: render, atrasadas: atrasadas, portal: portal, ETAPAS: ETAPAS };
})();
