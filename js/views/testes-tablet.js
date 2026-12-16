/* =====================================================================
   Classificação Final · testes-tablet.js · Projeto Gol Testes (etapa T1)
   · editor dos testes aplicados no tablet  (#/banco/tablet/<teste>)
   · importar da planilha do Excel (Conferência de Mercadoria e Cartões)
   · versões e publicação
   · cadastro dos tablets (Configurações › Tablets)
   ===================================================================== */
(function () {
  'use strict';
  var ui = window.CF.ui, api = window.CF.api, sb = window.CF.sb, esc = ui.esc, M = window.CF.testesMotor;
  function erro(e) { console.error(e); ui.toast(api.traduzErro(e), 'erro'); }
  async function q(p) { var r = await p; if (r.error) throw r.error; return r.data; }
  function dataHora(s) { if (!s) return '—'; var d = new Date(s); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  var TIPOS = [
    ['contar', 'Contar diferenças', '#ee7330', 'Original × cópia; o jovem diz quantos erros há na linha', true],
    ['marcar', 'Marcar o que mudou', '#2f6fd0', 'Cartão original × cópia; marca X nos campos diferentes', true],
    ['escolha', 'Múltipla escolha', '#8b6fd6', 'Pergunta com alternativas, com figura ou texto de apoio', true],
    ['tabela', 'Preencher tabela', '#3FA66B', 'Texto, número, data ou valor por célula', true],
    ['fotos', 'Código na foto', '#8b6fd6', 'Digita o código embaixo de cada foto de produto', true],
    ['varias', 'Marcar várias', '#ee7330', 'Toca em todas as opções certas (ex.: cartas)', true],
    ['grade', 'Grade de marcar', '#2f6fd0', 'Situações × opções, marca um ou mais X por linha', true],
    ['ordem', 'Colocar em ordem', '#e0a100', 'O jovem define a ordem dos itens', true],
    ['agrupar', 'Separar em grupos e ordenar', '#3f8f9a', 'Itens em setores, em ordem alfabética', true],
    ['memoria', 'Memorização', '#c2416f', 'Memoriza rostos e depois escreve nome e profissão', true],
    ['aberta', 'Resposta aberta', '#8a8486', 'Texto livre; o avaliador lê', true],
    ['missao', 'Jogo de logística (missão)', '#e0631f', 'Uma questão por vez: bilhetes, mapa de rotas e cenário da cidade', false],
    ['especial', 'Atividade especial', '#5b6b8a', 'Exercício interativo próprio (ex.: Programação)', false]
  ];
  function tipo(t) { return TIPOS.filter(function (x) { return x[0] === t; })[0] || TIPOS[0]; }
  var FAIXAS_PADRAO = { pontos: [[5, 36], [4, 27], [3, 18], [2, 9], [1, 1], [0, 0]], percentual: [[5, 80], [4, 60], [3, 40], [2, 20], [1, 0]] };
  function faixasPadrao(modo) { return FAIXAS_PADRAO[modo].map(function (f) { return { nota: f[0], min: f[1] }; }); }

  /* =================== Editor do teste =================== */
  async function editor(area, testeId) {
    area.innerHTML = '<div class="girando" style="margin:40px auto"></div>';
    var t, rasc, versoes;
    try {
      var r = await Promise.all([q(sb.from('testes').select('*').eq('id', testeId).maybeSingle()), q(sb.from('teste_tablet').select('*').eq('teste_id', testeId).maybeSingle()),
        q(sb.from('teste_tablet_versoes').select('versao, nota, publicada_em').eq('teste_id', testeId).order('versao', { ascending: false }))]);
      t = r[0]; rasc = r[1]; versoes = r[2] || [];
    } catch (e) { area.innerHTML = '<div class="aviso aviso-erro">' + esc(api.traduzErro(e)) + '</div>'; return; }
    if (!t) { area.innerHTML = '<a class="voltar" href="#/banco">← Banco de testes</a><div class="aviso aviso-erro">Teste não encontrado.</div>'; return; }
    var est = JSON.parse(JSON.stringify((rasc && rasc.estrutura) || {}));
    est.tempo_min = est.tempo_min || 10; est.partes = est.partes || []; est.modo_nota = est.modo_nota || 'pontos'; est.faixas = est.faixas && est.faixas.length ? est.faixas : faixasPadrao(est.modo_nota);
    var tablet = t.tablet !== false, mudou = false;
    var pub = rasc ? rasc.versao_publicada : 0;

    function desenhar() {
      var total = M.total(est);
      area.innerHTML = '<a class="voltar" href="#/banco">← Banco de testes</a>' +
        '<header class="cabecalho"><div><h1>' + esc(t.nome) + (t.codigo ? ' <span class="cod cod-teste">' + esc(t.codigo) + '</span>' : '') + '</h1><p>Teste aplicado no tablet · ' + (pub ? 'versão ' + pub + ' nos tablets' : 'ainda não publicado') + (mudou ? ' · <b>alterações não salvas</b>' : '') + '</p></div>' +
          '<div class="botoes-topo"><button type="button" class="btn" id="tt-prev">👁 Pré-visualizar</button><button type="button" class="btn" id="tt-imp">⬆ Importar da planilha</button><button type="button" class="btn" id="tt-sal">Salvar rascunho</button><button type="button" class="btn btn-pri" id="tt-pub">Publicar versão ' + (versoes.length ? versoes[0].versao + 1 : 1) + '</button></div></header>' +
        '<section class="card bloco"><h2 class="tt-h">Dados do teste <label class="tt-tab"><input type="checkbox" id="tt-ativo"' + (tablet ? ' checked' : '') + '> 📱 Aplicado no tablet</label></h2>' +
          '<div class="tt-grade"><label class="campo"><span>Tempo do teste (minutos)</span><input class="entrada" id="tt-tempo" inputmode="numeric" value="' + esc(est.tempo_min) + '"></label></div>' +
          '<div class="tt-qx"><label><input type="checkbox" id="tt-calc"' + (est.calculadora ? ' checked' : '') + '> calculadora no teste</label><label><input type="checkbox" id="tt-abas"' + (est.abas ? ' checked' : '') + '> partes em abas (tarefas)</label><label>Tela <select class="entrada" id="tt-ori"><option value="">automática</option><option value="paisagem"' + (est.orientacao === 'paisagem' ? ' selected' : '') + '>deitada</option><option value="retrato"' + (est.orientacao === 'retrato' ? ' selected' : '') + '>em pé</option><option value="livre"' + (est.orientacao === 'livre' ? ' selected' : '') + '>livre</option></select></label></div>' +
          '<label class="campo"><span>Instruções para o jovem</span><textarea class="entrada" id="tt-instr" rows="3">' + esc(est.instrucoes || '') + '</textarea></label></section>' +
        explicacaoEd() +
        '<section class="card bloco"><h2 class="tt-h">Partes do teste <small class="dica">total possível: ' + String(total).replace('.', ',') + ' pontos</small></h2><div id="tt-partes">' +
          (est.partes.length ? est.partes.map(parteEd).join('') : '<p class="dica vz">Nenhuma parte ainda. Escolha um tipo abaixo ou importe da planilha.</p>') + '</div>' +
          '<div class="tt-add"><span class="dica">+ Parte:</span>' + TIPOS.filter(function (x) { return x[0] !== 'missao'; }).map(function (x) { return '<button type="button" class="btn btn-p" data-add="' + x[0] + '"' + (x[4] ? '' : ' disabled title="Entra na etapa T3"') + '>' + esc(x[1]) + (x[4] ? '' : ' · T3') + '</button>'; }).join('') + '</div></section>' +
        '<section class="card bloco"><h2 class="tt-h">Nota de 0 a 5 <small class="dica">a nota é a da maior faixa alcançada</small></h2>' +
          '<div class="tt-modo"><label><input type="radio" name="tt-modo" value="pontos"' + (est.modo_nota === 'pontos' ? ' checked' : '') + '> por pontos</label><label><input type="radio" name="tt-modo" value="percentual"' + (est.modo_nota === 'percentual' ? ' checked' : '') + '> por % do total (como nos Cartões)</label></div>' +
          '<div class="tt-faixas">' + est.faixas.slice().sort(function (a, b) { return b.nota - a.nota; }).map(function (f) {
            return '<label class="tt-fx tt-n' + f.nota + '"><b>' + f.nota + '</b><span>a partir de</span><input class="entrada" data-fx="' + f.nota + '" value="' + esc(String(f.min).replace('.', ',')) + '"><small>' + (est.modo_nota === 'percentual' ? '%' : 'pontos') + '</small></label>'; }).join('') + '</div></section>' +
        '<section class="card bloco"><h2 class="tt-h">Versões</h2>' + (versoes.length ? versoes.map(function (v, i) {
          return '<div class="tt-ver"><b>v' + v.versao + '</b>' + ui.pill(i === 0 ? 'Nos tablets' : 'Anterior', i === 0 ? 'ok' : 'neu') + '<span>' + esc(v.nota || '—') + '</span><small>' + dataHora(v.publicada_em) + '</small></div>'; }).join('') : '<p class="dica vz">Nenhuma versão publicada ainda.</p>') +
          '<p class="dica">Ao publicar, os tablets baixam a versão nova na próxima conexão. Turmas que já começaram este teste continuam na versão em que começaram.</p></section>';
      ligar();
    }
    function explicacaoEd() {
      var ex = est.explicacao || {}, ps = (ex.passos && ex.passos.length ? ex.passos : [['', ''], ['', ''], ['', '']]);
      return '<section class="card bloco"><h2 class="tt-h">Explicação antes do teste <small class="dica">tela "Como fazer este teste", que o jovem vê antes de iniciar</small></h2><div id="tt-exp">' +
        ps.map(function (x, i) { return '<div class="tt-passo"><b>' + (i + 1) + '</b><input class="entrada" data-ept="' + i + '" value="' + esc(x[0] || '') + '" placeholder="Título do passo"><input class="entrada" data-epx="' + i + '" value="' + esc(x[1] || '') + '" placeholder="Explicação do passo"></div>'; }).join('') +
        '</div><div class="tt-add"><button type="button" class="btn btn-p" id="tt-exp-mais">+ Passo</button></div>' +
        '<div class="tt-grade"><label class="campo"><span>Exemplo resolvido</span><textarea class="entrada" id="tt-ex" rows="2">' + esc(ex.exemplo || '') + '</textarea></label>' +
        '<label class="campo"><span>Dica (erros comuns)</span><textarea class="entrada" id="tt-dica" rows="2">' + esc(ex.dica || '') + '</textarea></label></div></section>';
    }
    function inp(v, a) { return '<input class="entrada tt-c" value="' + esc(v == null ? '' : v) + '"' + (a || '') + '>'; }
    function parteEd(p, i) {
      var tp = tipo(p.tipo), h = '<div class="tt-parte" style="--c:' + tp[2] + '" data-p="' + i + '"><header><b>' + (i + 1) + ' · ' + esc(tp[1]) + '</b><span class="dica">' + String(M.totalParte(p)).replace('.', ',') + ' pontos</span>' +
        '<span class="tt-pa"><button type="button" class="btn btn-p" data-sobe="' + i + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn btn-p perigo" data-rem="' + i + '">Remover parte</button></span></header>' +
        '<div class="tt-grade"><label class="campo"><span>Título (opcional)</span><input class="entrada" data-pt="titulo" value="' + esc(p.titulo || '') + '"></label>' +
        '<label class="campo"><span>Instrução desta parte (opcional)</span><input class="entrada" data-pt="instrucoes" value="' + esc(p.instrucoes || '') + '"></label></div>';
      if (p.tipo === 'contar') {
        var cols = p.colunas || [];
        h += '<div class="tt-grade"><label class="campo"><span>Colunas (separe por vírgula)</span><input class="entrada" data-pt="colunas" value="' + esc(cols.join(', ')) + '"></label>' +
          '<label class="campo"><span>Botões de resposta</span><input class="entrada" data-pt="opcoes" value="' + esc((p.opcoes || ['–', '1', '2', '3', '4']).join(', ')) + '"></label></div>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>#</th>' + cols.map(function (c) { return '<th>Original · ' + esc(c) + '</th>'; }).join('') + cols.map(function (c) { return '<th>Cópia · ' + esc(c) + '</th>'; }).join('') + '<th>Gabarito</th><th>Pontos</th><th></th></tr></thead><tbody>' +
          (p.linhas || []).map(function (l, k) {
            return '<tr data-l="' + k + '"><td>' + (k + 1) + '</td>' + cols.map(function (c, j) { return '<td>' + inp((l.original || [])[j], ' data-o="' + j + '"') + '</td>'; }).join('') + cols.map(function (c, j) { return '<td>' + inp((l.copia || [])[j], ' data-cp="' + j + '"') + '</td>'; }).join('') +
              '<td>' + inp(l.gabarito, ' data-g style="width:56px"') + '</td><td>' + inp(l.pontos == null ? 1 : l.pontos, ' data-pts style="width:56px"') + '</td><td><button type="button" class="ico perigo" data-rl="' + k + '" aria-label="Remover linha">×</button></td></tr>';
          }).join('') + '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-linha="' + i + '">+ Linha</button><button type="button" class="btn btn-p" data-auto="' + i + '" title="Conta quantas colunas da cópia estão diferentes do original">Calcular gabarito pelas diferenças</button></div>';
      } else if (p.tipo === 'fotos') {
        h += '<div class="tt-qs">' + (p.itens || []).map(function (x, k) { return '<div class="tt-q" data-fi="' + k + '"><div class="tt-qm"><div class="tt-qimg">' + (x.imagem ? '<img src="' + esc(x.imagem) + '" alt="">' : '<span class="dica">sem foto</span>') + '<label class="btn btn-p">' + (x.imagem ? 'Trocar foto' : '+ Foto') + '<input type="file" accept="image/*" data-ffoto hidden></label></div>' +
          '<div class="tt-grade"><label class="campo"><span>Código certo (vazio = produto que não foi pedido)</span>' + inp(x.gabarito, ' data-fg') + '</label><label class="campo"><span>Penalidade se preencher (só para vazio)</span>' + inp(x.penalidade || 0, ' data-fp inputmode="decimal"') + '</label></div></div><button type="button" class="ico perigo" data-rfi="' + k + '" aria-label="Remover">×</button></div>'; }).join('') +
          '</div><div class="tt-add"><button type="button" class="btn btn-p" data-nfi="' + i + '">+ Foto</button><span class="dica">Código certo vale 1 ponto (comparação exata).</span></div>';
      } else if (p.tipo === 'varias') {
        h += '<label class="campo"><span>Pergunta</span>' + inp(p.enunciado, ' data-ve') + '</label><label><input type="checkbox" data-vv' + (p.visual === 'envelope' ? ' checked' : '') + '> mostrar como envelopes (cartas)</label>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Opção (uma linha por linha de texto)</th><th>Certa</th><th>Pontos</th><th></th></tr></thead><tbody>' + (p.opcoes || []).map(function (o, k) {
            return '<tr data-vo="' + k + '"><td><textarea class="entrada" data-vt rows="2">' + esc((o.linhas || [o.texto || '']).join('\n')) + '</textarea></td><td><input type="checkbox" data-vc' + (o.correta ? ' checked' : '') + '></td><td>' + inp(o.pontos == null ? 1 : o.pontos, ' data-vp style="width:70px"') + '</td><td><button type="button" class="ico perigo" data-rvo="' + k + '" aria-label="Remover">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-nvo="' + i + '">+ Opção</button><span class="dica">Ganha os pontos de cada opção certa que marcar.</span></div>';
      } else if (p.tipo === 'grade') {
        var gcol = p.colunas || [];
        h += '<label class="campo"><span>Pergunta</span>' + inp(p.enunciado, ' data-ge') + '</label><div class="tt-grade"><label class="campo"><span>Colunas (vírgula)</span>' + inp(gcol.join(', '), ' data-gcs') + '</label><label class="campo"><span>Pontos por acerto</span>' + inp(p.pontos_acerto == null ? 1 : p.pontos_acerto, ' data-gpa') + '</label></div>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Situação</th>' + gcol.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + (p.linhas || []).map(function (l, li) {
            return '<tr data-gli="' + li + '"><td>' + inp(l, ' data-gl2') + '</td>' + gcol.map(function (c, ci) { return '<td><input type="checkbox" data-gok="' + ci + '"' + (((p.certas || [])[li] || []).indexOf(ci) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '<td><button type="button" class="ico perigo" data-rgl="' + li + '" aria-label="Remover">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-ngl="' + i + '">+ Situação</button><span class="dica">Marque as opções certas de cada linha.</span></div>';
      } else if (p.tipo === 'aberta') {
        h += '<label class="campo"><span>Pergunta</span><textarea class="entrada" data-ap rows="2">' + esc(p.pergunta || '') + '</textarea></label><label class="campo"><span>Pontos (o avaliador dá a nota da resposta)</span>' + inp(p.pontos || 0, ' data-apt style="width:90px"') + '</label>';
      } else if (p.tipo === 'ordem') {
        h += '<label class="campo"><span>Contexto (um por linha, aparece em destaque para o jovem)</span><textarea class="entrada" data-od="ctx" rows="2">' + esc((p.contexto || []).join('\n')) + '</textarea></label>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Item</th><th>Posição certa</th><th></th></tr></thead><tbody>' + (p.itens || []).map(function (t2, k) {
            return '<tr data-oi="' + k + '"><td>' + inp(t2, ' data-ot') + '</td><td>' + inp((p.gabarito || [])[k], ' data-og inputmode="numeric" style="width:70px"') + '</td><td><button type="button" class="ico perigo" data-roi="' + k + '" aria-label="Remover">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-noi="' + i + '">+ Item</button><span class="dica">1 ponto para cada item na posição certa.</span></div>';
      } else if (p.tipo === 'agrupar') {
        h += '<div class="tt-grade"><label class="campo"><span>Lugares em cada grupo</span><input class="entrada" data-ag="vagas" inputmode="numeric" value="' + esc(p.vagas || 6) + '"></label></div>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Grupo / setor</th><th>Cor</th><th></th></tr></thead><tbody>' + (p.grupos || []).map(function (g, gi) { return '<tr data-gi="' + gi + '"><td>' + inp(g.nome, ' data-gn') + '</td><td><input type="color" data-gc value="' + esc(g.cor || '#3f8f9a') + '"></td><td><button type="button" class="ico perigo" data-rgi="' + gi + '" aria-label="Remover">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-ngi="' + i + '">+ Grupo</button></div>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Item (na ordem da prateleira)</th><th>Grupo certo</th><th></th></tr></thead><tbody>' + (p.itens || []).map(function (it, k) {
            return '<tr data-ai="' + k + '"><td>' + inp(it.texto, ' data-at') + '</td><td><select class="entrada" data-ag2>' + (p.grupos || []).map(function (g, gi) { return '<option value="' + gi + '"' + (+it.grupo === gi ? ' selected' : '') + '>' + esc(g.nome) + '</option>'; }).join('') + '</select></td><td><button type="button" class="ico perigo" data-rai="' + k + '" aria-label="Remover">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-nai="' + i + '">+ Item</button><span class="dica">Vale ponto o item no grupo certo e na posição alfabética certa dentro do grupo (a ordem é calculada sozinha).</span></div>';
      } else if (p.tipo === 'memoria') {
        h += '<div class="tt-grade"><label class="campo"><span>Tempo para memorizar (segundos)</span><input class="entrada" data-mm="memo_seg" inputmode="numeric" value="' + esc(p.memo_seg || 180) + '"></label><label class="campo"><span>&nbsp;</span><span><input type="checkbox" data-mm="embaralhar"' + (p.embaralhar ? ' checked' : '') + '> embaralhar a ordem dos rostos na hora de responder</span></label></div>' +
          '<p class="dica">O tempo do teste (no alto) é o total: memorizar + responder. Correção flexível: ignora acentos, maiúsculas e pontuação, e aceita uma letra trocada, a mais ou a menos em palavras com mais de 4 letras.</p>' +
          '<div class="tt-qs">' + (p.pessoas || []).map(function (pe, k) {
            return '<div class="tt-q" data-pe="' + k + '"><div class="tt-qm"><div class="tt-qimg">' + (pe.foto ? '<img src="' + esc(pe.foto) + '" alt="">' : '<span class="dica">sem foto</span>') + '<label class="btn btn-p">' + (pe.foto ? 'Trocar foto' : '+ Foto') + '<input type="file" accept="image/*" data-pfoto hidden></label></div>' +
              '<div class="tt-grade"><label class="campo"><span>Nome</span>' + inp(pe.nome, ' data-pn') + '</label><label class="campo"><span>Sobrenome</span>' + inp(pe.sobrenome, ' data-ps') + '</label><label class="campo"><span>Profissão</span>' + inp(pe.profissao, ' data-pp') + '</label>' +
              '<label class="campo"><span>Também aceitar na profissão (vírgula)</span>' + inp(((pe.aceitas || {}).profissao || []).join(', '), ' data-pap') + '</label></div></div><button type="button" class="ico perigo" data-rpe="' + k + '" aria-label="Remover">×</button></div>'; }).join('') +
          '</div><div class="tt-add"><button type="button" class="btn btn-p" data-npe="' + i + '">+ Pessoa</button></div>';
      } else if (p.tipo === 'tabela') {
        var cs = p.colunas || [], TT = [['texto', 'Texto'], ['codigo', 'Código'], ['numero', 'Número'], ['valor', 'Valor (R$)'], ['data', 'Data'], ['lista', 'Lista de opções']];
        h += '<div class="tt-grade"><label class="campo"><span>Formato</span><select class="entrada" data-tb="estilo"><option value="linhas"' + (p.estilo !== 'cartoes' ? ' selected' : '') + '>Tabela (uma linha por item)</option><option value="cartoes"' + (p.estilo === 'cartoes' ? ' selected' : '') + '>Cartões (um lançamento por vez)</option></select></label>' +
          '<label class="campo"><span>Situação / texto de apoio (opcional)</span><textarea class="entrada" data-tb="apoio" rows="2">' + esc((p.apoio || {}).texto || '') + '</textarea></label></div>' +
          '<div class="tt-qx"><label><input type="checkbox" data-tb="exato"' + (p.exato ? ' checked' : '') + '> formato exato (datas, CNPJ e valores como no papel)</label><label><input type="checkbox" data-tb="sequencial"' + (p.sequencial ? ' checked' : '') + '> preencher em sequência</label><label><input type="checkbox" data-tb="auto_num"' + (p.auto_num ? ' checked' : '') + '> nº da linha vale 1 ponto</label>' +
          '<label>Exemplo <input class="entrada" data-tb="ex_de" value="' + esc((p.exemplo || {}).de || '') + '" style="width:110px"> → <input class="entrada" data-tb="ex_para" value="' + esc((p.exemplo || {}).para || '') + '" style="width:110px"></label></div>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>Coluna</th><th>Tipo</th><th>Já vem preenchida</th><th>Pode ficar vazia</th><th>Opções (lista)</th><th></th></tr></thead><tbody>' + cs.map(function (c, ci) {
            return '<tr data-tc="' + ci + '"><td>' + inp(c.rotulo, ' data-cr') + '</td><td><select class="entrada" data-ct>' + TT.map(function (x) { return '<option value="' + x[0] + '"' + (c.tipo === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></td>' +
              '<td><input type="checkbox" data-cf' + (c.fixo ? ' checked' : '') + '></td><td><input type="checkbox" data-cv' + (c.vazio_ok ? ' checked' : '') + '></td><td>' + inp((c.opcoes || []).join(', '), ' data-co') + '</td><td><button type="button" class="ico perigo" data-rc="' + ci + '" aria-label="Remover coluna">×</button></td></tr>';
          }).join('') + '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-nc="' + i + '">+ Coluna</button></div>' +
          '<p class="dica">Em cada linha: colunas "já vem preenchida" mostram o valor ao jovem; as outras guardam o gabarito.</p>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>#</th>' + cs.map(function (c) { return '<th>' + esc(c.rotulo) + (c.fixo ? ' <small>(mostra)</small>' : ' <small>(gabarito)</small>') + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
          (p.linhas || []).map(function (l, k) { return '<tr data-tl="' + k + '"><td>' + (k + 1) + '</td>' + cs.map(function (c) { var v2 = c.fixo ? (l.valores || {})[c.chave] : (l.gabarito || {})[c.chave]; return '<td>' + inp(v2, ' data-tv="' + esc(c.chave) + '"') + '</td>'; }).join('') + '<td><button type="button" class="ico perigo" data-rtl="' + k + '" aria-label="Remover linha">×</button></td></tr>'; }).join('') +
          '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-ntl="' + i + '">+ Linha</button></div>';
      } else if (p.tipo === 'missao') {   // 4.31.19 · conferência do jogo (só leitura): fase, enunciado e opção certa
        h += '<p class="dica">Jogo montado pelo arquivo do teste. Aqui você confere as questões e a resposta certa (✓). Câmbio: ' + esc(p.cambio || 'US$ 1 = R$ 5,00') + '</p><div class="tt-qs">' + (p.questoes || []).map(function (q, k) {
          return '<div class="tt-q"><div class="tt-qh"><b>' + (k + 1) + '</b><div><small class="dica">' + esc(q.fase || '') + ' · ' + ({ cartao: 'bilhetes', mapa: 'mapa de rotas', cenario: 'tocar no local' }[q.modo] || 'bilhetes') + '</small><div>' + esc(q.enunciado) + '</div></div></div>' +
            '<ul style="margin:6px 0 0;padding-left:20px">' + (q.opcoes || []).map(function (o, j) { return '<li' + (j === +q.correta ? ' style="font-weight:700;color:var(--pill-ok-tx)"' : '') + '>' + 'abcdefgh'.charAt(j) + ') ' + esc(o.texto) + (o.det ? ' · ' + esc(o.det) : '') + (o.off ? ' (indisponível)' : '') + (j === +q.correta ? ' ✓' : '') + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</div>';
      } else if (p.tipo === 'escolha') {
        var tx = p.textos || [], L = 'ABCDEFGH';
        h += '<details class="tt-txs"' + (tx.length ? ' open' : '') + '><summary>Textos de apoio (' + tx.length + ')</summary>' + tx.map(function (t2, ti) {
            return '<div class="tt-tx" data-tx="' + ti + '"><input class="entrada" data-txt="titulo" value="' + esc(t2.titulo || '') + '" placeholder="TEXTO I"><textarea class="entrada" data-txt="texto" rows="2">' + esc(t2.texto || '') + '</textarea><input class="entrada" data-txt="autor" value="' + esc(t2.autor || '') + '" placeholder="Autor / fonte"><button type="button" class="ico perigo" data-rtx="' + ti + '" aria-label="Remover texto">×</button></div>';
          }).join('') + '<button type="button" class="btn btn-p" data-ntx="' + i + '">+ Texto de apoio</button></details>' +
          '<div class="tt-qs">' + (p.questoes || []).map(function (q, k) {
            return '<div class="tt-q" data-q="' + k + '"><div class="tt-qh"><b>' + (k + 1) + '</b><textarea class="entrada" data-qe rows="2" placeholder="Enunciado da pergunta">' + esc(q.enunciado || '') + '</textarea><button type="button" class="ico perigo" data-rq="' + k + '" aria-label="Remover pergunta">×</button></div>' +
              '<div class="tt-qm"><div class="tt-qimg">' + (q.imagem ? '<img src="' + esc(q.imagem) + '" alt="">' : '<span class="dica">sem figura</span>') + '<label class="btn btn-p">' + (q.imagem ? 'Trocar figura' : '+ Figura') + '<input type="file" accept="image/*" data-qimg hidden></label>' + (q.imagem ? '<button type="button" class="btn btn-p" data-qsem>Tirar figura</button>' : '') + '</div>' +
              '<div class="tt-qa">' + (q.alternativas || []).map(function (a, j) { return '<label class="tt-alt"><input type="radio" name="tt-c-' + i + '-' + k + '" data-qc="' + j + '"' + (+q.correta === j ? ' checked' : '') + ' title="Alternativa correta"><b>' + L[j] + '</b><input class="entrada" data-qa value="' + esc(a) + '"' + (q.so_letras ? ' placeholder="(só a letra)"' : '') + '></label>'; }).join('') +
                '<div class="tt-qx"><button type="button" class="btn btn-p" data-qmais>+ alternativa</button><button type="button" class="btn btn-p" data-qmenos>− alternativa</button>' +
                '<label><input type="checkbox" data-qso' + (q.so_letras ? ' checked' : '') + '> só letras (opções estão na figura)</label>' +
                '<label>Vale <input class="entrada" data-qp value="' + esc(q.pontos == null ? 1 : q.pontos) + '" style="width:56px"> pt</label>' +
                '<label>Texto <select class="entrada" data-qt><option value="">—</option>' + tx.map(function (t2, ti) { return '<option value="' + ti + '"' + (q.texto === ti || q.texto === t2.id ? ' selected' : '') + '>' + esc(t2.titulo || 'Texto ' + (ti + 1)) + '</option>'; }).join('') + '</select></label>' +
                '<label>Seção <input class="entrada" data-qs value="' + esc(q.secao || '') + '" placeholder="opcional" style="width:150px"></label></div></div></div></div>';
          }).join('') + '</div><div class="tt-add"><button type="button" class="btn btn-p" data-nq="' + i + '">+ Pergunta</button><span class="dica">Marque o círculo da alternativa correta.</span></div>';
      } else if (p.tipo === 'marcar') {
        var C = [['banco', 'Banco'], ['bandeira', 'Bandeira'], ['numero', 'Número'], ['nome', 'Nome'], ['validade', 'Validade'], ['agencia', 'Agência'], ['cvv', 'CVV']];
        h += '<p class="dica">O gabarito sai sozinho: cada campo diferente entre o original e a cópia é uma diferença. Pontuação = acertos − marcações sem diferença (mínimo 0).</p>' +
          '<div class="tm-rolar"><table class="tt-tab sem-vista"><thead><tr><th>#</th><th></th>' + C.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th>Diferenças</th><th></th></tr></thead><tbody>' +
          (p.blocos || []).map(function (b, k) {
            var dif = M.diferencas(b);
            return ['original', 'copia'].map(function (lado, z) {
              return '<tr data-b="' + k + '" data-lado="' + lado + '"' + (z ? ' class="tt-cp"' : '') + '>' + (z ? '' : '<td rowspan="2">' + (k + 1) + '<br><small>orig. nº</small>' + inp(b.orig == null ? '' : b.orig, ' data-orig style="width:52px"') + '</td>') + '<td><small>' + (z ? 'Cópia' : 'Original') + '</small></td>' +
                C.map(function (c) { return '<td>' + inp((b[lado] || {})[c[0]], ' data-cb="' + c[0] + '"' + (z && dif.indexOf(c[0]) >= 0 ? ' style="border-color:#2f6fd0"' : '')) + '</td>'; }).join('') +
                (z ? '' : '<td rowspan="2"><b>' + dif.length + '</b></td><td rowspan="2"><button type="button" class="ico perigo" data-rb="' + k + '" aria-label="Remover bloco">×</button></td>') + '</tr>';
            }).join('');
          }).join('') + '</tbody></table></div><div class="tt-add"><button type="button" class="btn btn-p" data-bloco="' + i + '">+ Bloco</button></div>';
      }
      return h + '</div>';
    }
    function ler() {
      est.tempo_min = parseInt(area.querySelector('#tt-tempo').value, 10) || 10;
      est.instrucoes = area.querySelector('#tt-instr').value.trim();
      est.calculadora = area.querySelector('#tt-calc').checked; est.abas = area.querySelector('#tt-abas').checked; est.orientacao = area.querySelector('#tt-ori').value || undefined;
      est.explicacao = { passos: [].map.call(area.querySelectorAll('[data-ept]'), function (x) { var i = x.getAttribute('data-ept'); return [x.value.trim(), area.querySelector('[data-epx="' + i + '"]').value.trim()]; }).filter(function (x) { return x[0] || x[1]; }),
        exemplo: area.querySelector('#tt-ex').value.trim(), dica: area.querySelector('#tt-dica').value.trim() };
      tablet = area.querySelector('#tt-ativo').checked;
      var m = area.querySelector('input[name="tt-modo"]:checked'); est.modo_nota = m ? m.value : 'pontos';
      est.faixas = [].map.call(area.querySelectorAll('[data-fx]'), function (x) { return { nota: Number(x.getAttribute('data-fx')), min: parseFloat(x.value.replace(',', '.')) || 0 }; });
      area.querySelectorAll('.tt-parte').forEach(function (el) {
        var p = est.partes[el.getAttribute('data-p')];
        el.querySelectorAll('[data-pt]').forEach(function (x) {
          var k = x.getAttribute('data-pt');
          p[k] = (k === 'colunas' || k === 'opcoes') ? x.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : x.value.trim();
        });
        if (p.tipo === 'contar') p.linhas = [].map.call(el.querySelectorAll('tbody tr[data-l]'), function (tr) {
          return { original: [].map.call(tr.querySelectorAll('[data-o]'), function (x) { return x.value.trim(); }), copia: [].map.call(tr.querySelectorAll('[data-cp]'), function (x) { return x.value.trim(); }),
            gabarito: tr.querySelector('[data-g]').value.trim() || '-', pontos: parseFloat(tr.querySelector('[data-pts]').value.replace(',', '.')) || 0 };
        });
        if (p.tipo === 'fotos') { var antF = p.itens || []; p.itens = [].map.call(el.querySelectorAll('[data-fi]'), function (d) { var o = antF[+d.getAttribute('data-fi')] || {}; return { imagem: o.imagem || null, gabarito: d.querySelector('[data-fg]').value.trim().toUpperCase(), penalidade: parseFloat(d.querySelector('[data-fp]').value.replace(',', '.')) || 0 }; }); }
        if (p.tipo === 'varias') { p.enunciado = el.querySelector('[data-ve]').value.trim(); p.visual = el.querySelector('[data-vv]').checked ? 'envelope' : ''; p.opcoes = [].map.call(el.querySelectorAll('[data-vo]'), function (tr) { var ls = tr.querySelector('[data-vt]').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); return { linhas: ls, correta: tr.querySelector('[data-vc]').checked, pontos: parseFloat(tr.querySelector('[data-vp]').value.replace(',', '.')) || 0 }; }); }
        if (p.tipo === 'grade') { p.enunciado = el.querySelector('[data-ge]').value.trim(); p.colunas = el.querySelector('[data-gcs]').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); p.pontos_acerto = parseFloat(el.querySelector('[data-gpa]').value.replace(',', '.')) || 0;
          var gl = [].slice.call(el.querySelectorAll('[data-gli]')); p.linhas = gl.map(function (tr) { return tr.querySelector('[data-gl2]').value.trim(); }); p.certas = gl.map(function (tr) { return [].filter.call(tr.querySelectorAll('[data-gok]'), function (x) { return x.checked; }).map(function (x) { return +x.getAttribute('data-gok'); }); }); }
        if (p.tipo === 'aberta') { p.pergunta = el.querySelector('[data-ap]').value.trim(); p.pontos = parseFloat(el.querySelector('[data-apt]').value.replace(',', '.')) || 0; }
        if (p.tipo === 'ordem') {
          p.contexto = el.querySelector('[data-od="ctx"]').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          p.itens = [].map.call(el.querySelectorAll('[data-oi]'), function (tr) { return tr.querySelector('[data-ot]').value.trim(); });
          p.gabarito = [].map.call(el.querySelectorAll('[data-oi]'), function (tr) { return parseInt(tr.querySelector('[data-og]').value, 10) || 0; });
        }
        if (p.tipo === 'agrupar') {
          p.vagas = parseInt(el.querySelector('[data-ag="vagas"]').value, 10) || 6;
          p.grupos = [].map.call(el.querySelectorAll('[data-gi]'), function (tr) { return { nome: tr.querySelector('[data-gn]').value.trim(), cor: tr.querySelector('[data-gc]').value }; });
          p.itens = [].map.call(el.querySelectorAll('[data-ai]'), function (tr) { return { texto: tr.querySelector('[data-at]').value.trim(), grupo: +tr.querySelector('[data-ag2]').value }; });
        }
        if (p.tipo === 'memoria') {
          p.memo_seg = parseInt(el.querySelector('[data-mm="memo_seg"]').value, 10) || 180; p.embaralhar = el.querySelector('[data-mm="embaralhar"]').checked;
          var antP = p.pessoas || [];
          p.pessoas = [].map.call(el.querySelectorAll('[data-pe]'), function (d) { var o = antP[+d.getAttribute('data-pe')] || {};
            return { foto: o.foto || null, nome: d.querySelector('[data-pn]').value.trim(), sobrenome: d.querySelector('[data-ps]').value.trim(), profissao: d.querySelector('[data-pp]').value.trim(),
              aceitas: Object.assign({}, o.aceitas || {}, { profissao: d.querySelector('[data-pap]').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) }) }; });
        }
        if (p.tipo === 'tabela') {
          var g = function (k2) { return el.querySelector('[data-tb="' + k2 + '"]'); };
          p.estilo = g('estilo').value; p.exato = g('exato').checked; p.sequencial = g('sequencial').checked; p.auto_num = g('auto_num').checked;
          var ap = g('apoio').value.trim(); p.apoio = ap ? Object.assign({}, p.apoio || {}, { texto: ap }) : null;
          var ed = g('ex_de').value.trim(), ep = g('ex_para').value.trim(); p.exemplo = ed || ep ? { de: ed, para: ep } : null;
          var colsAnt = p.colunas || [];
          p.colunas = [].map.call(el.querySelectorAll('[data-tc]'), function (tr) {
            var o = colsAnt[+tr.getAttribute('data-tc')] || {}, rot = tr.querySelector('[data-cr]').value.trim() || 'Coluna';
            return Object.assign({}, o, { chave: o.chave || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), rotulo: rot, tipo: tr.querySelector('[data-ct]').value, fixo: tr.querySelector('[data-cf]').checked, vazio_ok: tr.querySelector('[data-cv]').checked,
              opcoes: tr.querySelector('[data-co]').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) });
          });
          p.linhas = [].map.call(el.querySelectorAll('[data-tl]'), function (tr) {
            var l = { valores: {}, gabarito: {} };
            tr.querySelectorAll('[data-tv]').forEach(function (x) { var c = p.colunas.filter(function (y) { return y.chave === x.getAttribute('data-tv'); })[0]; if (!c) return; (c.fixo ? l.valores : l.gabarito)[c.chave] = x.value.trim(); });
            return l;
          });
        }
        if (p.tipo === 'escolha') {
          p.textos = [].map.call(el.querySelectorAll('[data-tx]'), function (d, ti) { return { id: ti, titulo: d.querySelector('[data-txt="titulo"]').value.trim(), texto: d.querySelector('[data-txt="texto"]').value.trim(), autor: d.querySelector('[data-txt="autor"]').value.trim() }; });
          var antes = p.questoes || [];
          p.questoes = [].map.call(el.querySelectorAll('.tt-q'), function (d) {
            var k = +d.getAttribute('data-q'), o = antes[k] || {}, c = d.querySelector('[data-qc]:checked'), tv = d.querySelector('[data-qt]').value;
            return { enunciado: d.querySelector('[data-qe]').value.trim(), imagem: o.imagem || null, alternativas: [].map.call(d.querySelectorAll('[data-qa]'), function (x) { return x.value.trim(); }),
              correta: c ? +c.getAttribute('data-qc') : 0, pontos: parseFloat(d.querySelector('[data-qp]').value.replace(',', '.')) || 0, so_letras: d.querySelector('[data-qso]').checked,
              texto: tv === '' ? null : +tv, secao: d.querySelector('[data-qs]').value.trim() || null };
          });
        }
        if (p.tipo === 'marcar') {
          var bl = [];
          el.querySelectorAll('tbody tr[data-b]').forEach(function (tr) {
            var k = tr.getAttribute('data-b'), lado = tr.getAttribute('data-lado'); bl[k] = bl[k] || { original: {}, copia: {} };
            var on = tr.querySelector('[data-orig]'); if (on) { var nv = parseInt(on.value, 10); if (nv > 0) bl[k].orig = nv; else delete bl[k].orig; }
            tr.querySelectorAll('[data-cb]').forEach(function (x) { bl[k][lado][x.getAttribute('data-cb')] = x.value.trim(); });
          });
          p.blocos = bl.filter(Boolean);
        }
      });
    }
    function redesenhar() { ler(); mudou = true; var y = window.scrollY; desenhar(); window.scrollTo(0, y); }
    function ligar() {
      area.querySelectorAll('input, textarea').forEach(function (x) { x.addEventListener('change', function () { mudou = true; }); });
      area.querySelectorAll('input[name="tt-modo"]').forEach(function (x) { x.addEventListener('change', function () { ler(); est.faixas = faixasPadrao(est.modo_nota); redesenhar(); }); });
      area.querySelectorAll('[data-add]').forEach(function (b) { b.addEventListener('click', function () {
        ler(); var t2 = b.getAttribute('data-add');
        est.partes.push(t2 === 'contar' ? { tipo: 'contar', colunas: ['Artigo', 'Tamanho', 'Nº', 'Entrega'], opcoes: ['–', '1', '2', '3', '4'], linhas: [{ original: [], copia: [], gabarito: '-', pontos: 1 }] }
          : t2 === 'fotos' ? { tipo: 'fotos', itens: [{ imagem: null, gabarito: '', penalidade: 0 }] }
          : t2 === 'varias' ? { tipo: 'varias', enunciado: '', opcoes: [{ texto: '', correta: true, pontos: 1 }, { texto: '', correta: false, pontos: 1 }] }
          : t2 === 'grade' ? { tipo: 'grade', enunciado: '', linhas: [''], colunas: ['Opção 1', 'Opção 2'], certas: [[]], pontos_acerto: 1 }
          : t2 === 'aberta' ? { tipo: 'aberta', pergunta: '', pontos: 0 }
          : t2 === 'ordem' ? { tipo: 'ordem', contexto: [], itens: ['', ''], gabarito: [1, 2] }
          : t2 === 'agrupar' ? { tipo: 'agrupar', vagas: 6, grupos: [{ nome: 'Grupo 1', cor: '#3f8f9a' }], itens: [{ texto: '', grupo: 0 }] }
          : t2 === 'memoria' ? { tipo: 'memoria', memo_seg: 180, embaralhar: false, campos: [['nome', 'Nome'], ['sobrenome', 'Sobrenome'], ['profissao', 'Profissão']], pessoas: [{ foto: null, nome: '', sobrenome: '', profissao: '' }] }
          : t2 === 'tabela' ? { tipo: 'tabela', estilo: 'linhas', exato: false, colunas: [{ chave: 'c1', rotulo: 'Coluna 1', tipo: 'texto' }], linhas: [{ valores: {}, gabarito: {} }] }
          : t2 === 'escolha' ? { tipo: 'escolha', textos: [], questoes: [{ enunciado: '', alternativas: ['', '', '', ''], correta: 0, pontos: 1 }] }
          : { tipo: 'marcar', blocos: [{ original: {}, copia: {} }] });
        mudou = true; desenhar();
      }); });
      area.querySelectorAll('[data-rem]').forEach(function (b) { b.addEventListener('click', async function () { if (!(await ui.confirmar('Remover esta parte?', 'A parte e o gabarito dela saem do rascunho.', 'Remover', 'Cancelar'))) return; ler(); est.partes.splice(+b.getAttribute('data-rem'), 1); mudou = true; desenhar(); }); });
      area.querySelectorAll('[data-sobe]').forEach(function (b) { b.addEventListener('click', function () { ler(); var i = +b.getAttribute('data-sobe'); var x = est.partes.splice(i, 1)[0]; est.partes.splice(i - 1, 0, x); redesenhar(); }); });
      area.querySelectorAll('[data-linha]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-linha')].linhas.push({ original: [], copia: [], gabarito: '-', pontos: 1 }); redesenhar(); }); });
      area.querySelectorAll('[data-bloco]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-bloco')].blocos.push({ original: {}, copia: {} }); redesenhar(); }); });
      area.querySelectorAll('[data-rl]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.closest('.tt-parte').getAttribute('data-p')]; p.linhas.splice(+b.getAttribute('data-rl'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-rb]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.closest('.tt-parte').getAttribute('data-p')]; p.blocos.splice(+b.getAttribute('data-rb'), 1); redesenhar(); }); });
      function pe(b) { return est.partes[+b.closest('.tt-parte').getAttribute('data-p')]; }
      area.querySelectorAll('[data-nfi]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-nfi')].itens.push({ imagem: null, gabarito: '', penalidade: 0 }); redesenhar(); }); });
      area.querySelectorAll('[data-rfi]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).itens.splice(+b.getAttribute('data-rfi'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-nvo]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-nvo')].opcoes.push({ linhas: [''], correta: false, pontos: 1 }); redesenhar(); }); });
      area.querySelectorAll('[data-rvo]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).opcoes.splice(+b.getAttribute('data-rvo'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-ngl]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-ngl')]; p.linhas.push(''); p.certas.push([]); redesenhar(); }); });
      area.querySelectorAll('[data-rgl]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = pe(b), k = +b.getAttribute('data-rgl'); p.linhas.splice(k, 1); p.certas.splice(k, 1); redesenhar(); }); });
      area.querySelectorAll('[data-ffoto]').forEach(function (inpF) { inpF.addEventListener('change', function () {
        var f = inpF.files[0]; if (!f) return; var fr = new FileReader();
        fr.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 300 / im.width, 240 / im.height), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
          ler(); pe(inpF).itens[+inpF.closest('[data-fi]').getAttribute('data-fi')].imagem = cv.toDataURL('image/jpeg', .8); redesenhar(); }; im.src = fr.result; };
        fr.readAsDataURL(f);
      }); });
      area.querySelectorAll('[data-noi]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-noi')]; p.itens.push({ texto: '', posicao: p.itens.length + 1 }); redesenhar(); }); });
      area.querySelectorAll('[data-roi]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).itens.splice(+b.getAttribute('data-roi'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-ngi]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-ngi')]; p.grupos.push({ nome: 'Grupo ' + (p.grupos.length + 1), itens: [] }); redesenhar(); }); });
      area.querySelectorAll('[data-rgi]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).grupos.splice(+b.getAttribute('data-rgi'), 1); ler(); redesenhar(); }); });
      area.querySelectorAll('[data-npk]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-npk')].pessoas.push({ nome: '', sobrenome: '', profissao: '' }); redesenhar(); }); });
      area.querySelectorAll('[data-rpk]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).pessoas.splice(+b.getAttribute('data-rpk'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-pimg]').forEach(function (inpF) { inpF.addEventListener('change', function () {
        var f = inpF.files[0]; if (!f) return; var fr = new FileReader();
        fr.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 320 / im.width, 320 / im.height), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
          ler(); pe(inpF).pessoas[+inpF.closest('[data-pk]').getAttribute('data-pk')].imagem = cv.toDataURL('image/jpeg', .8); redesenhar(); }; im.src = fr.result; };
        fr.readAsDataURL(f);
      }); });
      area.querySelectorAll('[data-noi]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-noi')]; p.itens.push(''); p.gabarito.push(p.itens.length); redesenhar(); }); });
      area.querySelectorAll('[data-roi]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = pe(b), k = +b.getAttribute('data-roi'); p.itens.splice(k, 1); p.gabarito.splice(k, 1); redesenhar(); }); });
      area.querySelectorAll('[data-ngi]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-ngi')].grupos.push({ nome: 'Grupo', cor: '#8b6fd6' }); redesenhar(); }); });
      area.querySelectorAll('[data-rgi]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = pe(b), gi = +b.getAttribute('data-rgi'); p.grupos.splice(gi, 1); p.itens.forEach(function (it) { if (it.grupo === gi) it.grupo = 0; else if (it.grupo > gi) it.grupo--; }); redesenhar(); }); });
      area.querySelectorAll('[data-nai]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-nai')].itens.push({ texto: '', grupo: 0 }); redesenhar(); }); });
      area.querySelectorAll('[data-rai]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).itens.splice(+b.getAttribute('data-rai'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-npe]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-npe')].pessoas.push({ foto: null, nome: '', sobrenome: '', profissao: '' }); redesenhar(); }); });
      area.querySelectorAll('[data-rpe]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).pessoas.splice(+b.getAttribute('data-rpe'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-pfoto]').forEach(function (inpF) { inpF.addEventListener('change', function () {
        var f = inpF.files[0]; if (!f) return; var fr = new FileReader();
        fr.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 300 / im.width, 300 / im.height), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
          ler(); pe(inpF).pessoas[+inpF.closest('[data-pe]').getAttribute('data-pe')].foto = cv.toDataURL('image/jpeg', .8); redesenhar(); }; im.src = fr.result; };
        fr.readAsDataURL(f);
      }); });
      area.querySelectorAll('[data-nc]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-nc')]; p.colunas.push({ chave: 'c' + Date.now().toString(36), rotulo: 'Coluna ' + (p.colunas.length + 1), tipo: 'texto' }); redesenhar(); }); });
      area.querySelectorAll('[data-rc]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).colunas.splice(+b.getAttribute('data-rc'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-ntl]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-ntl')].linhas.push({ valores: {}, gabarito: {} }); redesenhar(); }); });
      area.querySelectorAll('[data-rtl]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).linhas.splice(+b.getAttribute('data-rtl'), 1); redesenhar(); }); });
      function qi(b) { return +b.closest('.tt-q').getAttribute('data-q'); }
      area.querySelectorAll('[data-nq]').forEach(function (b) { b.addEventListener('click', function () { ler(); est.partes[+b.getAttribute('data-nq')].questoes.push({ enunciado: '', alternativas: ['', '', '', ''], correta: 0, pontos: 1 }); redesenhar(); }); });
      area.querySelectorAll('[data-rq]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).questoes.splice(+b.getAttribute('data-rq'), 1); redesenhar(); }); });
      area.querySelectorAll('[data-ntx]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = est.partes[+b.getAttribute('data-ntx')]; p.textos = p.textos || []; p.textos.push({ id: p.textos.length, titulo: 'TEXTO ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][p.textos.length] || '', texto: '', autor: '' }); redesenhar(); }); });
      area.querySelectorAll('[data-rtx]').forEach(function (b) { b.addEventListener('click', function () { ler(); var p = pe(b), ti = +b.getAttribute('data-rtx'); p.textos.splice(ti, 1); p.textos.forEach(function (t2, n) { t2.id = n; }); p.questoes.forEach(function (q) { if (q.texto === ti) q.texto = null; else if (q.texto > ti) q.texto--; }); redesenhar(); }); });
      area.querySelectorAll('[data-qmais]').forEach(function (b) { b.addEventListener('click', function () { ler(); var q = pe(b).questoes[qi(b)]; if (q.alternativas.length < 8) q.alternativas.push(''); redesenhar(); }); });
      area.querySelectorAll('[data-qmenos]').forEach(function (b) { b.addEventListener('click', function () { ler(); var q = pe(b).questoes[qi(b)]; if (q.alternativas.length > 2) { q.alternativas.pop(); if (q.correta >= q.alternativas.length) q.correta = 0; } redesenhar(); }); });
      area.querySelectorAll('[data-qsem]').forEach(function (b) { b.addEventListener('click', function () { ler(); pe(b).questoes[qi(b)].imagem = null; redesenhar(); }); });
      area.querySelectorAll('[data-qimg]').forEach(function (inpF) { inpF.addEventListener('change', function () {
        var f = inpF.files[0]; if (!f) return; var fr = new FileReader();
        fr.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 640 / im.width, 420 / im.height), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
          ler(); pe(inpF).questoes[qi(inpF)].imagem = cv.toDataURL('image/jpeg', .78); redesenhar(); }; im.src = fr.result; };
        fr.readAsDataURL(f);
      }); });
      area.querySelectorAll('[data-auto]').forEach(function (b) { b.addEventListener('click', function () {
        ler(); var p = est.partes[+b.getAttribute('data-auto')];
        p.linhas.forEach(function (l) { var n = 0; (l.original || []).forEach(function (v, j) { if (String(v).trim().toUpperCase() !== String((l.copia || [])[j] || '').trim().toUpperCase()) n++; }); l.gabarito = n ? String(n) : '-'; });
        redesenhar(); ui.toast('Gabarito calculado. Confira as linhas antes de publicar.', 'ok');
      }); });
      area.querySelector('#tt-exp-mais').addEventListener('click', function () { ler(); est.explicacao.passos.push(['', '']); redesenhar(); });
      area.querySelector('#tt-sal').addEventListener('click', function () { salvar(this); });
      area.querySelector('#tt-pub').addEventListener('click', function () { publicar(this); });
      area.querySelector('#tt-prev').addEventListener('click', function () { ler(); previa(est, t); });
      area.querySelector('#tt-imp').addEventListener('click', function () { importar(function (novo) { ler(); est.partes = est.partes.concat(novo.partes); if (novo.faixas) { est.faixas = novo.faixas; est.modo_nota = novo.modo_nota; } if (novo.tempo_min) est.tempo_min = novo.tempo_min; if (novo.instrucoes && !est.instrucoes) est.instrucoes = novo.instrucoes; if (novo.explicacao && !(est.explicacao && est.explicacao.passos && est.explicacao.passos.length)) est.explicacao = novo.explicacao; if (novo.orientacao) est.orientacao = novo.orientacao; if (novo.calculadora) est.calculadora = true; if (novo.abas) est.abas = true; mudou = true; desenhar(); }); });
    }
    async function salvar(bt) {
      ler(); bt.disabled = true;
      try { await q(sb.rpc('teste_tablet_salvar', { p_teste: t.id, p_estrutura: est, p_tablet: tablet })); mudou = false; ui.toast('Rascunho salvo.', 'ok'); desenhar(); }
      catch (e) { erro(e); bt.disabled = false; }
    }
    async function publicar(bt) {
      ler();
      if (!est.partes.length) { ui.toast('Inclua pelo menos uma parte antes de publicar.', 'erro'); return; }
      var j = ui.janela({ titulo: 'Publicar nova versão', largura: 520, corpo: '<p>Os tablets baixam esta versão na próxima conexão. Turmas que já começaram este teste continuam na versão antiga.</p><label class="campo"><span>O que mudou (opcional)</span><input class="entrada" id="tt-nota" placeholder="ex.: 2 linhas corrigidas no gabarito"></label>',
        botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Publicar', principal: true, aoClicar: async function (f) {
          try {
            await q(sb.rpc('teste_tablet_salvar', { p_teste: t.id, p_estrutura: est, p_tablet: true }));
            var v = await q(sb.rpc('teste_tablet_publicar', { p_teste: t.id, p_nota: f.querySelector('#tt-nota').value }));
            ui.toast('Versão ' + v + ' publicada.', 'ok'); setTimeout(function () { editor(area, testeId); }, 50); return true;
          } catch (e) { erro(e); return false; }
        } }] });
    }
    window.onbeforeunload = function () { return mudou ? 'Há alterações não salvas.' : undefined; };
    desenhar();
  }

  /* =================== Pré-visualização =================== */
  function previa(est, t) {
    var j = ui.janela({ titulo: '👁 ' + t.nome + ' · como o jovem vê', largura: 1180, confirmarDescarte: false, corpo: '<div class="tm-topo"><b>' + esc(t.nome) + '</b><span class="tm-tempo">⏱ ' + String(est.tempo_min || 10).padStart(2, '0') + ':00</span></div><div class="tm-caixa"></div><p class="dica" id="tm-res" style="text-align:center"></p>',
      botoes: [{ texto: 'Fechar', acao: 'fechar' }, { texto: 'Finalizar (ver a correção)', principal: true, aoClicar: function (f) { var r = mot.corrigir(); f.querySelector('#tm-res').innerHTML = 'Prévia da correção: <b>' + String(r.pontos).replace('.', ',') + ' de ' + String(r.total).replace('.', ',') + ' pontos</b> · nota <b>' + r.nota + '</b>. No tablet, o jovem não vê nota nem gabarito.'; return false; } }] });
    var mot = M.desenhar(j.elemento.querySelector('.tm-caixa'), est);
  }

  /* =================== Importar da planilha =================== */
  function importar(aoTerminar) {
    var j = ui.janela({ titulo: 'Importar da planilha', largura: 640, confirmarDescarte: false,
      corpo: '<p>Escolha a planilha do teste (.xlsx). O sistema lê os dados, o gabarito e as faixas da nota e mostra o que encontrou antes de incluir.</p><input type="file" id="ip-arq" accept=".xlsx,.xls"><div id="ip-res" style="margin-top:12px"></div>',
      botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Incluir no teste', principal: true, aoClicar: function () { if (!achado) { ui.toast('Escolha uma planilha primeiro.', 'erro'); return false; } aoTerminar(achado); return true; } }] });
    var achado = null, res = j.elemento.querySelector('#ip-res');
    j.elemento.querySelector('#ip-arq').addEventListener('change', async function () {
      var f = this.files[0]; if (!f) return; res.innerHTML = '<div class="girando"></div>';
      try {
        var wb = window.XLSX.read(await f.arrayBuffer(), { type: 'array' });
        achado = lerCartoes(wb) || (await lerModeloT31(wb)) || (await lerModeloT32(wb)) || (await lerModeloT33(wb)) || (await lerModeloT34(wb)) || lerConferencia(wb);
        if (!achado) { res.innerHTML = '<div class="aviso aviso-erro">Não reconheci esta planilha. Por enquanto o sistema lê a Conferência de Mercadoria, os Cartões de Crédito, o Raciocínio Lógico, os Conhecimentos Gerais, o Português, a Alteração de Códigos, a Logística, o Controle Financeiro, a Habilidade de Retenção, a Priorização de Tarefas, a Organização de Produtos, o Recebimento de Materiais e o Administrativo I.</div>'; return; }
        res.innerHTML = '<table class="tabela mini"><tbody>' + achado.resumo.map(function (r) { return '<tr><td>' + (r[2] ? '⚠️' : '✅') + '</td><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
      } catch (e) { console.error(e); res.innerHTML = '<div class="aviso aviso-erro">Não foi possível ler a planilha.</div>'; }
    });
  }
  function cel(ws, ref) { var c = ws[ref]; return c ? (c.w != null ? c.w : c.v) : ''; }
  function txt(v) { return String(v == null ? '' : v).trim(); }
  function lerCartoes(wb) {
    var ws = wb.Sheets['Dados Cartões']; if (!ws) return null;
    var orig = {}, blocos = [];
    for (var r = 6; r <= 40; r++) {   // originais: da linha 6 até a primeira linha vazia (antes da tabela das cópias)
      var n = parseInt(cel(ws, 'A' + r), 10); if (!n || !txt(cel(ws, 'B' + r))) { if (Object.keys(orig).length) break; continue; }
      orig[n] = ['B', 'C', 'D', 'E', 'F', 'G', 'H'].map(function (c) { return txt(cel(ws, c + r)); }); }
    for (var r2 = 22; r2 <= 80; r2++) {
      var o = parseInt(cel(ws, 'B' + r2), 10), cp = ['C', 'D', 'E', 'F', 'G', 'H', 'I'].map(function (c) { return txt(cel(ws, c + r2)); });
      if (!o || !orig[o] || !cp[0]) continue;
      function objeto(a) { return { banco: a[0], bandeira: a[1], numero: a[2], nome: a[3], validade: a[4], agencia: a[5], cvv: a[6] }; }
      blocos.push({ orig: o, original: objeto(orig[o]), copia: objeto(cp) });
    }
    if (!blocos.length) return null;
    var p = { tipo: 'marcar', titulo: '', blocos: blocos }, dif = M.totalParte(p);
    return { partes: [p], modo_nota: 'percentual', faixas: faixasPadrao('percentual'), tempo_min: 10,
      instrucoes: 'Para cada cópia (2ª coluna), encontre o cartão original na 1ª coluna e marque X nos campos que estão diferentes. Se estiver igual, não marque.',
      resumo: [['Tipo', 'Marcar o que mudou (blocos de cartões)'], ['Dados', blocos.length + ' blocos (original e cópia)'], ['Gabarito', dif + ' diferenças, calculadas comparando original e cópia'], ['Faixas da nota', '% do total: 0 → 1, 20 → 2, 40 → 3, 60 → 4, 80 → 5'], ['Tempo', 'não está na planilha · usei 10 min; ajuste no editor', true]] };
  }
  // Raciocínio Lógico, Conhecimentos Gerais e Português: reconhece a planilha e usa o modelo pronto (questões, gabarito, faixas e figuras recortadas)
  async function lerModeloT31(wb) {
    var nomes = wb.SheetNames.join('|'), cod = /Racioc[ií]nio/i.test(nomes) ? 'RL' : /PORT/i.test(nomes) ? 'LP' : null;
    if (!cod && wb.Sheets['Teste'] && /CONHECIMENTOS/i.test(String(cel(wb.Sheets['Teste'], 'A1')))) cod = 'CG';
    if (!cod) return null;
    var r = await fetch('assets/modelos/t31.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('modelo');
    var m = (await r.json())[cod], qs = m.partes[0].questoes, tot = M.total(m);
    var NOME = { RL: 'Raciocínio Lógico', CG: 'Conhecimentos Gerais', LP: 'Língua Portuguesa' }[cod];
    return { partes: m.partes, modo_nota: m.modo_nota, faixas: m.faixas, tempo_min: m.tempo_min, instrucoes: m.instrucoes, explicacao: m.explicacao,
      resumo: [['Teste', NOME], ['Tipo', 'Múltipla escolha' + (cod === 'RL' ? ' com figura (figuras recortadas de cada exercício)' : cod === 'LP' ? ' com textos de apoio' : '')], ['Perguntas', qs.length + ' · total ' + tot + ' pontos'],
        ['Gabarito', 'lido da aba de correção da planilha'], ['Faixas da nota', m.faixas.map(function (f) { return f.nota + ': ' + f.min; }).join(' · ')], ['Tempo', m.tempo_min + ' minutos'], ['Explicação', 'rascunho dos passos, exemplo e dica incluído (revise)']] };
  }
  // Alteração de Códigos, Logística e Controle Financeiro: reconhece a planilha e usa o modelo pronto (dados, gabarito e faixas)
  async function lerModeloT32(wb) {
    var nomes = wb.SheetNames.join('|'), cod = /Alterar C[oó]digos/i.test(nomes) ? 'COD' : /Controle de Estoque/i.test(nomes) ? 'LOG' : /Controle Financeiro/i.test(nomes) ? 'CF' : null;
    if (!cod) return null;
    var r = await fetch('assets/modelos/t32.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('modelo');
    var m = (await r.json())[cod], p = m.partes[0], tot = M.total(m);
    var NOME = { COD: 'Alteração de Códigos', LOG: 'Logística (Controle de Estoque)', CF: 'Controle Financeiro' }[cod];
    return { partes: m.partes, modo_nota: m.modo_nota, faixas: m.faixas, tempo_min: m.tempo_min, instrucoes: m.instrucoes, explicacao: m.explicacao, orientacao: m.orientacao,
      resumo: [['Teste', NOME], ['Tipo', 'Preencher tabela' + (p.estilo === 'cartoes' ? ' · lançamentos em cartões, em sequência' : '')], ['Linhas', p.linhas.length + ' · total ' + tot + ' pontos'],
        ['Correção', p.exato ? 'formato exato (datas DD/MM/AAAA, CNPJ com pontuação, valores com vírgula e 2 casas)' : 'pelo conteúdo (68,9 = 68,90 = R$ 68,90; Branca = Branco)'],
        ['Gabarito', 'lido da aba de correção da planilha'], ['Faixas da nota', m.faixas.map(function (f) { return f.nota + ': ' + f.min; }).join(' · ')], ['Tempo', m.tempo_min + ' minutos'], ['Explicação', 'rascunho incluído (revise)']] };
  }
  // Habilidade de Retenção, Priorização de Tarefas e Organização de Produtos: reconhece a planilha e usa o modelo pronto
  async function lerModeloT33(wb) {
    var nomes = wb.SheetNames.join('|'), cod = /Reten[cç][aã]o/i.test(nomes) ? 'RET' : /Prioriza/i.test(nomes) ? 'PRI' : /ORGANIZA[CÇ][AÃ]O DE PRODUTOS/i.test(nomes) ? 'ORG' : null;
    if (!cod) return null;
    var r = await fetch('assets/modelos/t33.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('modelo');
    var m = (await r.json())[cod], p = m.partes[0], tot = M.total(m);
    var INFO = { RET: ['Habilidade de Retenção', 'Memorização: 8 rostos com fotos da planilha, ' + Math.round(p.memo_seg / 60) + ' min para memorizar, correção flexível'], PRI: ['Priorização de Tarefas', 'Colocar em ordem: 10 tarefas'], ORG: ['Organização de Produtos', 'Separar em grupos: 30 produtos em 5 setores, em ordem alfabética'] }[cod];
    return { partes: m.partes, modo_nota: m.modo_nota, faixas: m.faixas, tempo_min: m.tempo_min, instrucoes: m.instrucoes, explicacao: m.explicacao, orientacao: m.orientacao,
      resumo: [['Teste', INFO[0]], ['Tipo', INFO[1]], ['Pontos', 'total ' + tot], ['Gabarito', cod === 'ORG' ? 'setores da aba de correção; ordem alfabética calculada pelo sistema (corrigidos "Tefefone" → Telefone e "Grampiador" → Grampeador)' : 'lido da aba de correção da planilha'],
        ['Faixas da nota', m.faixas.map(function (f) { return f.nota + ': ' + f.min; }).join(' · ')], ['Tempo', m.tempo_min + ' minutos' + (cod === 'RET' ? ' (3 para memorizar + 7 para responder)' : '')], ['Explicação', 'rascunho incluído (revise)']] };
  }
  // Habilidade de Retenção, Priorização de Tarefas e Organização de Produtos
  async function lerModeloT33(wb) {
    var nomes = wb.SheetNames.join('|'), cod = /Reten[cç][aã]o/i.test(nomes) ? 'RET' : /Prioriza/i.test(nomes) ? 'PRI' : /ORGANIZA/i.test(nomes) ? 'ORG' : null;
    if (!cod) return null;
    var r = await fetch('assets/modelos/t33.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('modelo');
    var m = (await r.json())[cod], tot = M.total(m);
    var NOME = { RET: 'Habilidade de Retenção', PRI: 'Priorização de Tarefas', ORG: 'Organização de Produtos' }[cod];
    var TIPO = { RET: 'Memorização (8 rostos com as fotos da planilha · 3 min para memorizar + 7 min para responder)', PRI: 'Colocar em ordem (10 tarefas)', ORG: 'Separar em 5 setores e ordenar (30 produtos)' }[cod];
    return { partes: m.partes, modo_nota: m.modo_nota, faixas: m.faixas, tempo_min: m.tempo_min, instrucoes: m.instrucoes, explicacao: m.explicacao, orientacao: m.orientacao,
      resumo: [['Teste', NOME], ['Tipo', TIPO], ['Total', tot + ' pontos'], ['Gabarito', cod === 'ORG' ? 'setor de cada produto lido da planilha; a ordem alfabética é calculada sozinha (corrigidos "Tefefone" e "Grampiador")' : 'lido da aba de correção da planilha'],
        ['Faixas da nota', m.faixas.map(function (f) { return f.nota + ': ' + f.min; }).join(' · ')], ['Tempo', m.tempo_min + ' minutos'], ['Explicação', 'rascunho incluído (revise)']] };
  }
  // Recebimento de Materiais e Administrativo I
  async function lerModeloT34(wb) {
    var nomes = wb.SheetNames.join('|'), cod = /Recebimento/i.test(nomes) ? 'REC' : /ADMINISTRATIVO/i.test(nomes) ? 'ADM' : null;
    if (!cod) return null;
    var r = await fetch('assets/modelos/t34.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('modelo');
    var m = (await r.json())[cod], tot = M.total(m);
    var NOME = { REC: 'Recebimento de Materiais', ADM: 'Administrativo I' }[cod];
    var TIPO = { REC: 'Tarefas em abas: nota fiscal (quantidades e totais), códigos nas 11 fotos e resposta aberta · com calculadora', ADM: 'Tarefas em abas: cartas (marcar várias), grade de comunicação e pedido de compra · com calculadora' }[cod];
    return { partes: m.partes, modo_nota: m.modo_nota, faixas: m.faixas, tempo_min: m.tempo_min, instrucoes: m.instrucoes, explicacao: m.explicacao, orientacao: m.orientacao, calculadora: m.calculadora, abas: m.abas,
      resumo: [['Teste', NOME], ['Tipo', TIPO], ['Total', String(Math.round(tot * 100) / 100).replace('.', ',') + ' pontos'], ['Gabarito', 'lido da aba de correção da planilha'],
        ['Faixas da nota', m.faixas.map(function (f) { return f.nota + ': ' + String(f.min).replace('.', ','); }).join(' · ')], ['Tempo', m.tempo_min + ' minutos'], ['Explicação', 'rascunho incluído (revise)']] };
  }
  function lerConferencia(wb) {
    var ws = wb.Sheets[wb.SheetNames[0]], cor = wb.Sheets[wb.SheetNames[1]]; if (!ws || !cor) return null;
    var linhas = [];
    for (var r = 14; r <= 120; r++) {
      var o = ['A', 'B', 'C', 'D'].map(function (c) { return txt(cel(ws, c + r)); }), cp = ['F', 'G', 'H', 'I'].map(function (c) { return txt(cel(ws, c + r)); });
      if (!o[0] && !cp[0]) { if (linhas.length) break; continue; }
      var g = txt(cel(cor, 'B' + (r - 12)));
      linhas.push({ original: o, copia: cp, gabarito: g === '' ? '-' : g, pontos: 1 });
    }
    if (linhas.length < 3) return null;
    var n = linhas.length, fx = n === 43 ? faixasPadrao('pontos') : [[5, .84], [4, .63], [3, .42], [2, .21], [1, .01], [0, 0]].map(function (x) { return { nota: x[0], min: Math.ceil(n * x[1]) }; });
    return { partes: [{ tipo: 'contar', titulo: '', colunas: ['Artigo', 'Tamanho', 'Nº', 'Entrega'], opcoes: ['–', '1', '2', '3', '4'], linhas: linhas }], modo_nota: 'pontos', faixas: fx, tempo_min: 10,
      instrucoes: 'Compare a Cópia com o Original e informe, em cada linha, quantos erros a cópia tem. Se não houver erro, marque "–".',
      resumo: [['Tipo', 'Contar diferenças (original × cópia)'], ['Dados', n + ' linhas'], ['Gabarito', 'lido da aba de correção da planilha'], ['Faixas da nota', fx.map(function (f) { return f.nota + ': ' + f.min; }).join(' · ') + ' pontos'], ['Tempo', 'não está na planilha · usei 10 min; ajuste no editor', true]] };
  }

  /* =================== Configurações › Tablets =================== */
  async function tablets(area) {
    if (window.CF.avisoPedidos) window.CF.avisoPedidos();
    var ABAS = [['lista', 'Tablets'], ['ped', 'Pedidos'], ['tst', 'Testes do tablet'], ['port', 'Listas para portaria'], ['res', 'Resultados recebidos'], ['fotos', 'Fotos para aprovar'], ['hist', 'Histórico'], ['conf', 'Instalar e configurar']];
    var abaTb = 'lista'; try { abaTb = localStorage.getItem('cf_tb_aba') || 'lista'; } catch (e) {}
    area.innerHTML = '<header class="cabecalho"><div><h1>Tablets</h1><p>Projeto Gol Testes · tablets liberados, pedidos, resultados e configurações do app</p></div>' +
      '<div class="botoes-topo"><button type="button" class="btn" id="tb-etq">' + ui.icone('impressora', 17) + 'Imprimir etiquetas</button><button type="button" class="btn" id="tb-novo">' + ui.icone('mais', 17) + 'Cadastrar com código</button><button type="button" class="btn" id="tb-port">' + ui.icone('papel', 17) + 'Lista para portaria</button><button type="button" class="btn btn-pri" id="tb-qr">' + ui.icone('camera', 17) + 'Ler QR do tablet</button></div></header>' +
      '<div class="tb-kp" id="tb-kp"></div>' +
      '<nav class="tb-abas" role="tablist">' + ABAS.map(function (a) { return '<button type="button" role="tab" data-tbaba="' + a[0] + '">' + a[1] + '<em id="tb-n-' + a[0] + '" hidden></em></button>'; }).join('') + '</nav>' +
      '<div class="tb-pn" data-pn="lista"><div id="tb-lista"><div class="girando" style="margin:30px auto"></div></div><p class="dica">Se um tablet sumir, use "⋯ › Desativar": a chave dele para de funcionar na hora. Os resultados que ele já enviou continuam valendo.</p></div>' +
      '<div class="tb-pn" data-pn="ped"><section class="card pt-tab" id="tb-ped"></section></div>' +
      '<div class="tb-pn" data-pn="tst"><div id="tb-tst"><div class="girando" style="margin:30px auto"></div></div></div>' +
      '<div class="tb-pn" data-pn="port"><section class="card pt-tab" id="tb-portl"></section></div>' +
      '<div class="tb-pn" data-pn="res"><section class="card bloco" id="tb-abertas"></section><section class="card pt-tab" id="tb-res"><h2>Resultados recebidos dos tablets</h2><div class="girando" style="margin:20px auto"></div></section></div>' +
      '<div class="tb-pn" data-pn="fotos"><section class="card pt-tab" id="tb-fotos"></section></div>' +
      '<div class="tb-pn" data-pn="hist"><section class="card pt-tab" id="tb-hist"></section></div>' +
      '<div class="tb-pn" data-pn="conf"><div class="e3-g2"><article class="tb-c3" style="--c:#ee7330" id="tb-inst"></article><div class="e3-col"><article class="tb-c3" style="--c:#3FA66B" id="tb-pin"></article><article class="tb-c3" style="--c:#8a8486" id="tb-modo"></article></div></div></div>';
    ui.seletorVisao(area, 'tablets', 'cards');
    function irAba(a) {
      abaTb = a; try { localStorage.setItem('cf_tb_aba', a); } catch (e) {}
      area.querySelectorAll('[data-tbaba]').forEach(function (b) { var on = b.getAttribute('data-tbaba') === a; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
      area.querySelectorAll('.tb-pn').forEach(function (p) { p.hidden = p.getAttribute('data-pn') !== a; });
      if (a === 'res' && window.CF.t43) window.CF.t43.abertas(area.querySelector('#tb-abertas'));
    }
    area.querySelectorAll('[data-tbaba]').forEach(function (b) { b.addEventListener('click', function () { irAba(b.getAttribute('data-tbaba')); }); });
    irAba(abaTb);
    /* 4.32.2 · Testes do tablet: situação de cada teste que vai para o app (editar e publicar) */
    async function testesDoTablet() {
      var box = area.querySelector('#tb-tst'); if (!box) return;
      var ts, rs, vs;
      try {
        var r = await Promise.all([q(sb.from('testes').select('id, nome, area_id, ativo, tablet')), q(sb.from('teste_tablet').select('teste_id, estrutura, versao_publicada, atualizado_em')),
          q(sb.from('teste_tablet_versoes').select('teste_id, versao, publicada_em')), q(sb.from('areas').select('id, nome')).catch(function () { return []; })]);
        ts = r[0] || []; rs = r[1] || []; vs = r[2] || []; var ars = r[3] || [];
      } catch (e) { box.innerHTML = '<div class="aviso aviso-erro">' + esc(api.traduzErro(e)) + '</div>'; return; }
      var IC = [[/log[ií]stic|embarque/i, '🚚'], [/financ/i, '💰'], [/c[óo]digo/i, '🔢'], [/prioriz/i, '📋'], [/portugu/i, '📝'], [/racioc/i, '🧩'], [/conhecimento/i, '🌎'], [/reten/i, '🧠'], [/organiza/i, '📦'], [/recebimento/i, '📥'], [/administr|adm\b/i, '🗂'], [/confer/i, '✅'], [/cart/i, '💳']];
      function ic(n) { for (var i = 0; i < IC.length; i++) if (IC[i][0].test(n)) return IC[i][1]; return '📝'; }
      var itens = rs.map(function (r) {
        var t = ts.filter(function (x) { return x.id === r.teste_id; })[0]; if (!t || t.ativo === false) return null;
        var est = r.estrutura || {}, ult = vs.filter(function (v) { return v.teste_id === r.teste_id; }).sort(function (a, b) { return b.versao - a.versao; })[0];
        var pub = r.versao_publicada || 0, alt = pub && ult && r.atualizado_em && new Date(r.atualizado_em) > new Date(new Date(ult.publicada_em).getTime() + 60000);
        var sit = !pub ? 'rasc' : alt ? 'alt' : 'pub', ar = (ars.filter(function (a) { return a.id === t.area_id; })[0] || {}).nome || '';
        var ps = est.partes || [], miss = ps.some(function (p) { return p.tipo === 'missao'; });
        return { t: t, r: r, sit: sit, pub: pub, area: ar, info: (est.tempo_min || '?') + ' min · ' + (miss ? (ps[0].questoes || []).length + ' questões · jogo' : ps.length + ' parte' + (ps.length === 1 ? '' : 's')) + (est.orientacao === 'paisagem' ? ' · deitada' : ''), ult: ult };
      }).filter(Boolean).sort(function (a, b) { return a.t.nome.localeCompare(b.t.nome); });
      var COR = { rasc: '#E9B500', pub: '#3FA66B', alt: '#ee7330' }, TX = { rasc: 'Rascunho', pub: 'Publicado no tablet', alt: 'Alterado · falta publicar' };
      var cnt = { rasc: 0, pub: 0, alt: 0 }; itens.forEach(function (x) { cnt[x.sit]++; });
      contaAba('tst', itens.length);
      var f = 'todos', bus = '';
      function desenha() {
        var vis = itens.filter(function (x) { return (f === 'todos' || x.sit === f) && (!bus || ui.normalizar(x.t.nome + ' ' + x.area).indexOf(bus) >= 0); });
        box.innerHTML = ui.resumo([['#3FA66B', '✓', cnt.pub, 'publicados', ''], ['#E9B500', '✎', cnt.rasc, 'rascunhos', ''], ['#ee7330', '⬆', cnt.alt, 'alterados, falta publicar', ''], ['#2f6fd0', '📱', (window.CF_CONFIG || {}).versaoAppTablet || '—', 'versão do app', '']]) +
          '<div class="tst-bar"><label class="busca">' + ui.icone('busca', 17) + '<span class="sr">Buscar</span><input type="search" id="tst-b" placeholder="Buscar teste" value="' + esc(bus) + '"></label>' +
          '<div class="filtros">' + [['todos', 'Todos', itens.length], ['pub', 'Publicados', cnt.pub], ['rasc', 'Rascunhos', cnt.rasc], ['alt', 'Falta publicar', cnt.alt]].map(function (o) { return '<button type="button" data-tf="' + o[0] + '" aria-pressed="' + (f === o[0]) + '">' + o[1] + ' · ' + o[2] + '</button>'; }).join('') + '</div></div>' +
          (vis.length ? ui.grade(vis.map(function (x) {
            return ui.card({ cor: COR[x.sit], lead: '<span class="cv-ico">' + ic(x.t.nome) + '</span>', kicker: esc((x.area || 'SEM ÁREA').toUpperCase()), titulo: esc(x.t.nome), sub: esc(x.info),
              selo: ['VERSÃO', x.pub ? 'v' + x.pub : '—', x.pub ? '' : 'cz'],
              pills: '<span class="tb3-pill">● ' + TX[x.sit] + '</span><span class="tb3-dica">' + (x.sit === 'rasc' ? 'ainda não vai para os tablets' : 'alterado em ' + dh(x.r.atualizado_em)) + '</span>',
              acoes: '<a class="btn btn-p" href="#/banco/tablet/' + x.t.id + '">✏️ Editar</a>' + (x.sit !== 'pub' ? '<button type="button" class="btn btn-p btn-pri" data-tpub="' + x.t.id + '">⬆ Publicar</button>' : '<a class="btn btn-p" href="#/banco/tablet/' + x.t.id + '">Ver versões</a>') });
          })) : '<div class="card vazio dica vz">' + (itens.length ? 'Nenhum teste neste filtro.' : 'Nenhum teste do tablet ainda. Crie no Banco de testes e monte pelo editor do tablet.') + '</div>');
        box.querySelectorAll('[data-tf]').forEach(function (b) { b.addEventListener('click', function () { f = b.getAttribute('data-tf'); desenha(); }); });
        var ib = box.querySelector('#tst-b'); ib.addEventListener('input', function () { bus = ui.normalizar(ib.value); var p = ib.selectionStart; desenha(); var n = box.querySelector('#tst-b'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} });
        box.querySelectorAll('[data-tpub]').forEach(function (b) { b.addEventListener('click', function () {
          var x = itens.filter(function (y) { return y.t.id === b.getAttribute('data-tpub'); })[0];
          ui.janela({ titulo: 'Publicar ' + x.t.nome, largura: 520, corpo: '<p>Os tablets baixam esta versão na próxima conexão. Turmas que já começaram este teste continuam na versão antiga.</p><label class="campo"><span>O que mudou (opcional)</span><input class="entrada" id="tp-nota" placeholder="Ex.: revisão das questões"></label>',
            botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Publicar', principal: true, aoClicar: async function (jf) {
              try { var v = await q(sb.rpc('teste_tablet_publicar', { p_teste: x.t.id, p_nota: jf.querySelector('#tp-nota').value })); ui.toast('Versão ' + v + ' publicada.', 'ok'); testesDoTablet(); return true; }
              catch (e) { ui.toast(api.traduzErro(e), 'erro'); return false; }
            } }] });
        }); });
      }
      desenha();
    }
    /* 4.31.4 · abas no padrão das etiquetas */
    var IC4 = { ap: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>', rel: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', quem: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', nav: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>', txt: '<path d="M4 6h16M4 11h16M4 16h10"/>' };
    function li4(i, rot, v) { return '<li><svg viewBox="0 0 24 24">' + IC4[i] + '</svg><div><em>' + rot + '</em><b class="e3-b">' + v + '</b></div></li>'; }
    function nTb(id) { var t = lista.filter(function (x) { return x.id === id; })[0]; return t ? (String(t.etiqueta || t.nome.replace(/\D/g, '') || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 3) || '?') : ''; }
    function selo3(n) { return n ? '<span class="tb3-selo"><small>TABLET</small><i>' + esc(n) + '</i></span>' : ''; }
    function seloT(sm, txt, cls) { return '<span class="tb3-selo e3-sv ' + (cls || '') + '"><small>' + sm + '</small><i>' + txt + '</i></span>'; }
    function cab3(k, t, dir) { return '<div class="tb3-cab"><img src="assets/img/gol_dark.png" alt=""><div class="tb3-t"><small class="e3-k">' + k + '</small><b>' + t + '</b></div>' + (dir || '') + '</div>'; }
    function dh(d) { return d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '—'; }
    function contaAba(a, n) { var e = area.querySelector('#tb-n-' + a); if (!e) return; e.hidden = n == null; e.textContent = n == null ? '' : n; }
    var lista = [];
    setTimeout(testesDoTablet, 0);
    // Instalação no tablet: link e QR Code do app (mesma publicação, pasta testes/)
    var urlApp = location.origin + location.pathname.replace(/[^/]*$/, '') + 'testes/';
    function qrSVG(t) { if (typeof window.qrcode !== 'function') return ''; var qq = window.qrcode(0, 'M'); qq.addData(t); qq.make(); return qq.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }
    area.querySelector('#tb-inst').innerHTML = cab3('PASSO A PASSO', 'Instalar o app nos tablets', '<button type="button" class="e3-cb" data-guia-avaliador>🖨 Guia do avaliador</button>') +
      '<div class="e3-bx"><div class="tb-qr"><div class="tb-qrimg">' + qrSVG(urlApp) + '</div><ol>' +
      '<li>No tablet, abra o <b>Chrome</b> e leia o QR da <b>etiqueta</b> (ou este QR).</li>' +
      '<li>Toque em <b>⋮ › Instalar app</b>. O ícone <b>Gol Testes</b> aparece na tela inicial.</li>' +
      '<li>Abra o app e peça a liberação, ou libere na hora com o <b>PIN</b>.</li>' +
      '<li>Ligue a <b>Fixação de tela</b> (Configurações › Segurança › Fixar app).</li>' +
      '<li>Chrome atualizado e <b>economia de bateria desligada</b> para o app.</li></ol></div>' +
      '<p class="dica" style="margin:8px 0 0">Modo avaliador: segure o logo do topo por 3 segundos e digite o PIN. Endereço: <code>' + esc(urlApp) + '</code></p></div>';
    async function pinBox() {
      var cfg = {}; try { cfg = (await q(sb.from('configuracoes').select('tablet_pin_hash').limit(1)))[0] || {}; } catch (e) {}
      var b = area.querySelector('#tb-pin');
      b.style.setProperty('--c', cfg.tablet_pin_hash ? '#3FA66B' : '#e0a100'); b.innerHTML = cab3('SEGURANÇA', 'PIN do avaliador', seloT('STATUS', cfg.tablet_pin_hash ? 'definido' : 'falta', cfg.tablet_pin_hash ? 'e3-ok' : 'e3-al')) + '<div class="e3-bx"><p class="dica" style="margin:0 0 10px">Um PIN de 4 números para o modo avaliador de todos os tablets. ' + (cfg.tablet_pin_hash ? '<b>Já está definido.</b> Para trocar, digite um novo.' : '<b>Ainda não foi definido.</b>') + ' O tablet guarda só uma versão protegida do PIN.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="entrada" id="tb-pin-v" type="password" inputmode="numeric" maxlength="4" placeholder="4 números" style="max-width:160px"><button type="button" class="btn btn-pri" id="tb-pin-s">Salvar PIN</button></div>' +
        '<p class="dica" style="margin:8px 0 0">Depois de trocar, os tablets recebem o PIN novo na próxima atualização (com internet).</p></div>';
      b.querySelector('#tb-pin-s').addEventListener('click', async function () {
        var v = b.querySelector('#tb-pin-v').value.trim();
        if (!/^\d{4}$/.test(v)) { ui.toast('O PIN precisa ter 4 números.', 'erro'); return; }
        try { var r = await sb.rpc('tablet_pin_definir', { p_pin: v }); if (r.error) throw r.error; ui.toast('PIN salvo.', 'ok'); pinBox(); } catch (e) { ui.toast(api.traduzErro(e), 'erro'); }
      });
    }
    pinBox();
    /* ---------- Pedidos de liberação (QR Code do tablet) ---------- */
    var vencidoEm = 0;
    async function pedidos() {
      var b = area.querySelector('#tb-ped'), ps = [], pes = [];
      if (Date.now() - vencidoEm > 60000) { vencidoEm = Date.now(); try { await sb.rpc('tablet_pedidos_vencer'); } catch (e) {} }   // mais de 24 h sem decisão: vencido
      try { ps = await q(sb.from('tablet_pedidos').select('id,codigo,aparelho,sistema,navegador,situacao,criado_em,decidido_em,decidido_por,tablet_id,alvo_tablet').order('criado_em', { ascending: false }).limit(60)); }
      catch (e) { try { ps = await q(sb.from('tablet_pedidos').select('id,codigo,aparelho,sistema,navegador,situacao,criado_em,decidido_em,tablet_id').order('criado_em', { ascending: false }).limit(60)); } catch (e2) { b.innerHTML = '<h2>Pedidos de liberação</h2><p class="dica">Falta rodar o SQL da versão 4.19.0.</p>'; return; } }
      var pend = ps.filter(function (x) { return x.situacao === 'pendente'; }), dec = ps.filter(function (x) { return x.situacao !== 'pendente'; }).slice(0, 12);
      contaAba('ped', pend.length || null); var kp0 = area.querySelector('#tb-kp'); kp0.setAttribute('data-ped', pend.length); var kb = kp0.querySelector('[data-kped] b'); if (kb) kb.textContent = pend.length;
      if (dec.some(function (x) { return x.decidido_por; })) { try { pes = await q(sb.from('perfis').select('id,nome')); } catch (e) {} }
      function pn(id) { var x = pes.filter(function (p) { return p.id === id; })[0]; return x ? x.nome : ''; }
      var porAlvo = {}; pend.forEach(function (x) { if (x.alvo_tablet) porAlvo[x.alvo_tablet] = (porAlvo[x.alvo_tablet] || 0) + 1; });
      function card(x) {
        var alvo = x.alvo_tablet ? nTb(x.alvo_tablet) || '?' : (x.situacao === 'liberado' && x.tablet_id ? nTb(x.tablet_id) : ''), pd = x.situacao === 'pendente';
        var cor = pd ? (x.alvo_tablet ? '#ee7330' : '#e0a100') : x.situacao === 'liberado' ? '#3FA66B' : x.situacao === 'vencido' ? '#8a8486' : '#D9534F';
        return '<article class="tb-c3' + (pd ? '' : ' e3-old') + '" style="--c:' + cor + '">' + cab3('PEDIDO', '<span class="e3-mono">' + esc(x.codigo.slice(0, 3) + '-' + x.codigo.slice(3)) + '</span>', alvo ? selo3(alvo) : seloT('SEM', 'etiqueta', 'e3-cz')) +
          '<div class="tb3-st"><span class="tb3-pill">● ' + esc(x.situacao) + '</span>' + (x.decidido_em ? '<span class="tb3-dica">' + dh(x.decidido_em) + '</span>' : '') + '</div>' +
          (pd && x.alvo_tablet && porAlvo[x.alvo_tablet] > 1 ? '<div class="e3-av al">⚠ ' + porAlvo[x.alvo_tablet] + ' pedidos para o TABLET ' + esc(alvo) + '. Libere só o do aparelho com essa etiqueta e rejeite os outros.</div>' : '') +
          (pd && x.alvo_tablet && (lista.filter(function (t) { return t.id === x.alvo_tablet && t.ativo && t.ligado_em; })[0]) ? '<div class="e3-av al">⚠ O TABLET ' + esc(alvo) + ' já está ligado em outro aparelho.</div>' : '') +
          (pd ? (x.alvo_tablet ? '<div class="e3-av ok">🏷 Pela etiqueta: ao liberar, este aparelho vira o <b>TABLET ' + esc(alvo) + '</b>.</div>' : '<div class="e3-av al">⚠ Sem etiqueta: ao liberar, vira um <b>tablet novo</b>. Prefira ler a etiqueta.</div>') : '') +
          '<div class="tb3-cor"><ul>' + li4('ap', 'APARELHO', esc([x.aparelho, x.sistema, x.navegador].filter(Boolean).join(' · ') || '—')) + li4('rel', 'PEDIDO EM', dh(x.criado_em)) + (pn(x.decidido_por) ? li4('quem', 'DECIDIDO POR', esc(pn(x.decidido_por))) : '') + '</ul></div>' +
          (pd ? '<div class="tb-ft tb3-ft"><button type="button" class="e3-rej" data-prej="' + x.codigo + '">Rejeitar</button><button type="button" data-ped="' + x.codigo + '">Ver pedido</button><button type="button" class="e3-lib" data-ped="' + x.codigo + '">' + (x.alvo_tablet ? 'Liberar como TABLET ' + esc(alvo) : 'Liberar') + '</button></div>' : '') + '</article>';
      }
      var semEtq = pend.filter(function (x) { return !x.alvo_tablet; });
      b.innerHTML = '<div class="e3-topo"><h2>Pedidos de liberação ' + (pend.length ? '<span class="pill pill-al">' + pend.length + ' pendente' + (pend.length > 1 ? 's' : '') + '</span>' : '') + '</h2>' +
        (semEtq.length ? '<button type="button" class="btn btn-perigo" id="tb-rej-todos">Rejeitar todos sem etiqueta (' + semEtq.length + ')</button>' : '') + '</div>' +
        '<p class="dica" style="margin:0 0 8px">Pelo QR da etiqueta, o pedido já vem com o número do tablet. Pedidos sem etiqueta criariam um tablet novo: prefira rejeitar e ler a etiqueta no aparelho. Pedido sem decisão por mais de 24 horas vence sozinho.</p>' +
        (ps.length ? (pend.length ? '<div class="e3-sec">AGUARDANDO DECISÃO</div><div class="tb-gr2">' + pend.map(card).join('') + '</div>' : '<p class="dica vz">Nenhum pedido aguardando.</p>') +
          (dec.length ? '<div class="e3-sec">ÚLTIMOS DECIDIDOS</div><div class="tb-gr2">' + dec.map(card).join('') + '</div>' : '') : '<p class="dica vz">Nenhum pedido ainda.</p>');
      b.querySelectorAll('[data-ped]').forEach(function (x) { x.addEventListener('click', function () { abrirPedido(x.getAttribute('data-ped')); }); });
      var rt = b.querySelector('#tb-rej-todos');
      if (rt) rt.addEventListener('click', async function () {
        if (!(await ui.confirmar('Rejeitar ' + semEtq.length + ' pedido' + (semEtq.length > 1 ? 's' : '') + ' sem etiqueta?', 'Os pedidos que vieram pela etiqueta continuam aguardando. Os tablets rejeitados podem pedir de novo lendo a etiqueta.', 'Rejeitar todos', 'Cancelar'))) return;
        rt.disabled = true; var ok = 0, falha = 0;
        for (var i = 0; i < semEtq.length; i++) { try { var r = await sb.rpc('tablet_pedido_decidir', { p_codigo: semEtq[i].codigo, p_liberar: false }); if (r.error) throw r.error; ok++; } catch (e) { falha++; if (falha === 1) erro(e); } }
        ui.toast(ok + ' pedido' + (ok !== 1 ? 's' : '') + ' rejeitado' + (ok !== 1 ? 's' : '') + (falha ? ' · ' + falha + ' com erro' : '') + '.', falha ? 'erro' : 'ok');
        pedidos(); historico(); if (window.CF.avisoPedidos) window.CF.avisoPedidos();
      });
      b.querySelectorAll('[data-prej]').forEach(function (x) { x.addEventListener('click', async function () {
        if (!(await ui.confirmar('Rejeitar o pedido ' + x.getAttribute('data-prej') + '?', 'O tablet volta a mostrar a tela de pedido. Se ele tem etiqueta, leia a etiqueta no aparelho.', 'Rejeitar', 'Cancelar'))) return;
        try { var r = await sb.rpc('tablet_pedido_decidir', { p_codigo: x.getAttribute('data-prej'), p_liberar: false }); if (r.error) throw r.error; ui.toast('Pedido rejeitado.', 'ok'); pedidos(); historico(); if (window.CF.avisoPedidos) window.CF.avisoPedidos(); } catch (e) { erro(e); }
      }); });
    }
    async function abrirPedido(codigo) {
      codigo = String(codigo || '').toUpperCase().replace(/^GOLT-PEDIDO:/, '').replace(/[^A-Z0-9]/g, '');
      var p = null, COLP = 'id,codigo,aparelho,sistema,navegador,situacao,criado_em,decidido_por,decidido_em,tablet_id';
      try { p = (await q(sb.from('tablet_pedidos').select(COLP + ',alvo_tablet').eq('codigo', codigo)))[0]; } catch (e) { try { p = (await q(sb.from('tablet_pedidos').select(COLP).eq('codigo', codigo)))[0]; } catch (e2) {} }
      if (!p) { ui.toast('Pedido não encontrado. Confira o QR Code do tablet.', 'erro'); return; }
      if (p.situacao !== 'pendente') { ui.toast('Este pedido já foi ' + p.situacao + '.', 'erro'); return; }
      var prox = 'TABLET ' + ('0' + (lista.length + 1)).slice(-2), alvo = p.alvo_tablet ? lista.filter(function (x) { return x.id === p.alvo_tablet; })[0] || { nome: 'tablet da etiqueta' } : null;
      function opcoesAlvo() {
        var ord = lista.slice().sort(function (a, b) { var ga = !a.ativo ? 2 : a.ligado_em ? 1 : 0, gb = !b.ativo ? 2 : b.ligado_em ? 1 : 0; return ga - gb || String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true }); });
        return '<option value="">Escolha o tablet…</option>' + ord.map(function (x) { var st = !x.ativo ? 'desativado' : !x.ligado_em ? 'aguardando ligar' : '⚠ já ligado em outro aparelho'; return '<option value="' + x.id + '">' + esc(x.nome) + ' · ' + st + (x.modelo ? ' · ' + esc(String(x.modelo).replace(/^Samsung\s+Galaxy\s+/i, '')) : '') + '</option>'; }).join('');
      }
      var jp = ui.janela({ titulo: '📱 Pedido de liberação de tablet', largura: 480,
        corpo: '<div class="et-res"><div><span>Pedido</span><p><b>' + esc(p.codigo.slice(0, 3) + '-' + p.codigo.slice(3)) + '</b></p></div><div><span>Aparelho</span><p>' + esc(p.aparelho || '—') + (p.sistema ? ' · ' + esc(p.sistema) : '') + '</p></div><div><span>Navegador</span><p>' + esc(p.navegador || '—') + '</p></div><div><span>Pedido feito</span><p>' + new Date(p.criado_em).toLocaleString('pt-BR') + '</p></div></div>' +
          (alvo && alvo.ativo && alvo.ligado_em ? '<div class="e3-av al" style="margin:12px 0 0">⚠ O <b>' + esc(alvo.nome) + '</b> já está ligado em outro aparelho. Liberar vai desligar esse aparelho.</div>' : '') +
          (alvo ? '<div class="et-alvo">🏷 Pedido feito pela <b>etiqueta</b> do <b>' + esc(alvo.nome) + '</b>. Ao liberar, este aparelho passa a ser o ' + esc(alvo.nome) + ' e o aparelho anterior deixa de funcionar.</div><input type="hidden" id="pd-nome" value="' + esc(alvo.nome) + '"><input type="hidden" id="pd-et" value="' + esc(alvo.etiqueta || '') + '">' :
          '<div class="e3-av al" style="margin:12px 0 0">⚠ Pedido sem etiqueta. Escolha qual tablet é este aparelho.</div>' +
          '<label class="campo" style="margin-top:12px"><span>Este aparelho é o</span><select class="entrada" id="pd-alvo">' + opcoesAlvo() + '</select></label>' +
          '<p class="dica" style="margin:4px 0 0">Os tablets que ainda não foram ligados aparecem primeiro. Se escolher um tablet já ligado, o aparelho antigo deixa de funcionar.</p>' +
          '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:600"><input type="checkbox" id="pd-novo"> É um tablet novo (fora da lista)</label>' +
          '<div id="pd-novo-c" hidden><label class="campo" style="margin-top:12px"><span>Nome do tablet</span><input class="entrada" id="pd-nome" value="' + esc(prox) + '"></label><label class="campo"><span>Etiqueta</span><input class="entrada" id="pd-et" value="' + esc(prox.replace(/\D/g, '')) + '"></label>' + camposId(null) + '</div>') +
          '<p class="dica">Fica registrado: quem decidiu, quando, aparelho e navegador.</p>',
        botoes: [{ texto: 'Rejeitar', tipo: 'perigo', aoClicar: async function () { try { var r = await sb.rpc('tablet_pedido_decidir', { p_codigo: p.codigo, p_liberar: false }); if (r.error) throw r.error; ui.toast('Pedido rejeitado.', 'ok'); carregar(); pedidos(); historico(); if (window.CF.avisoPedidos) window.CF.avisoPedidos(); return true; } catch (e) { ui.toast(api.traduzErro(e), 'erro'); return false; } } },
          { texto: 'Liberar tablet', principal: true, tipo: 'ok', aoClicar: async function (f) {
            try {
              var selA = f.querySelector('#pd-alvo'), novo = f.querySelector('#pd-novo'), pAlvo = null;
              if (!alvo) { if (novo && novo.checked) pAlvo = null; else { pAlvo = selA && selA.value; if (!pAlvo) { ui.toast('Escolha qual tablet é este aparelho (ou marque "É um tablet novo").', 'erro'); return false; } } }
              var argsD = { p_codigo: p.codigo, p_liberar: true, p_nome: (f.querySelector('#pd-nome') || {}).value, p_etiqueta: ((f.querySelector('#pd-et') || {}).value || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(), p_imei: lerId(f).imei, p_serie: lerId(f).serie, p_email: lerId(f).email };
              if (pAlvo) argsD.p_alvo = pAlvo;
              var tid = p.alvo_tablet || pAlvo, tl = tid && lista.filter(function (x) { return x.id === tid; })[0];
              if (tl && tl.ativo && tl.ligado_em) {   // 4.31.7 · o número já está ligado em outro aparelho
                var ult = tl.ultima_conexao ? new Date(tl.ultima_conexao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '—';
                if (!(await ui.confirmar(tl.nome + ' já está ligado em outro aparelho', 'Último uso: ' + ult + '. Liberar este pedido vai DESLIGAR o aparelho que hoje é o ' + tl.nome + '. Só confirme se o aparelho antigo foi trocado, formatado ou o app foi reinstalado.', 'Liberar e desligar o antigo', 'Cancelar'))) return false;
              }
              var r = await sb.rpc('tablet_pedido_decidir', argsD); if (r.error) throw r.error;
              ui.toast('Tablet liberado. Ele entra sozinho em alguns segundos.', 'ok'); carregar(); pedidos(); historico(); if (window.CF.avisoPedidos) window.CF.avisoPedidos(); return true; } catch (e) { ui.toast(api.traduzErro(e), 'erro'); return false; } } }] });
      var je = jp && jp.elemento;
      if (je && !alvo) {
        var bLib = [].filter.call(je.querySelectorAll('button'), function (x) { return /Liberar/.test(x.textContent); })[0], sa = je.querySelector('#pd-alvo'), nv = je.querySelector('#pd-novo');
        var rot = function () { if (!bLib) return; if (nv.checked) bLib.textContent = 'Liberar como tablet novo'; else { var o = sa.options[sa.selectedIndex]; bLib.textContent = sa.value ? 'Liberar como ' + o.textContent.split(' · ')[0] : 'Liberar tablet'; } };
        sa.addEventListener('change', rot); nv.addEventListener('change', function () { je.querySelector('#pd-novo-c').hidden = !nv.checked; sa.disabled = nv.checked; rot(); }); rot();
      }
    }
    function abrirCartao(id) {
      var x = lista.filter(function (t) { return t.id === id; })[0];
      if (!x) { ui.toast('Esta etiqueta é de um tablet que não está mais cadastrado.', 'erro'); return; }
      filtroTb = 'todos'; buscaTb = x.nome; irAba('lista'); desenhar();
      setTimeout(function () { var c = area.querySelector('[data-ed="' + id + '"]'); c = c && c.closest('article'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('tb-destaque'); setTimeout(function () { c.classList.remove('tb-destaque'); }, 2500); } }, 60);
      ui.toast(x.nome + ' · ' + (x.ativo ? (x.ligado_em ? 'ligado' : 'aguardando ligar') : 'desativado'), 'ok');
    }
    function lerQR() {
      var ativo = true, stream = null;
      var j = ui.janela({ titulo: 'Ler QR do tablet', largura: 520, corpo: '<p class="dica" style="margin:0 0 8px">Aponte a câmera para o QR Code da tela "Ligar este tablet" ou para a <b>etiqueta</b> do tablet (abre o cartão dele).</p><video id="qv" playsinline muted style="width:100%;border-radius:14px;background:#000"></video><canvas id="qc" style="display:none"></canvas>' +
        '<label class="campo" style="margin-top:10px"><span>Ou digite o pedido</span><input class="entrada" id="qd" placeholder="ex.: 4F7-K2Q" style="text-transform:uppercase"></label>',
        botoes: [{ texto: 'Fechar', acao: 'fechar' }, { texto: 'Abrir pedido', principal: true, aoClicar: function (f) { var v = f.querySelector('#qd').value; if (!v.trim()) { ui.toast('Digite o pedido ou leia o QR.', 'erro'); return false; } parar(); setTimeout(function () { abrirPedido(v); }, 30); return true; } }],
        aoFechar: function () { parar(); } });
      function parar() { ativo = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); }
      var el = j.elemento, video = el.querySelector('#qv'), canvas = el.querySelector('#qc'), c2 = canvas.getContext('2d'), det = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
      function achou(txt) {
        var mt = String(txt || '').match(/[?&]t=([0-9a-f-]{36})/i);
        if (mt) { parar(); j.fechar(true); abrirCartao(mt[1]); return; }   // etiqueta do tablet
        if (!/GOLT-PEDIDO:/i.test(txt)) return; parar(); j.fechar(true); abrirPedido(txt);
      }
      async function quadro() {
        if (!ativo || !document.body.contains(video)) { parar(); return; }
        try {
          if (video.readyState >= 2) {
            if (det) { var cs = await det.detect(video); if (cs[0]) { achou(cs[0].rawValue); return; } }
            else if (window.jsQR) { var w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 640 / w); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c2.drawImage(video, 0, 0, canvas.width, canvas.height); var img = c2.getImageData(0, 0, canvas.width, canvas.height), r = window.jsQR(img.data, img.width, img.height); if (r && r.data) { achou(r.data); return; } }
          }
        } catch (e) {}
        setTimeout(quadro, 200);
      }
      (async function () { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; await video.play(); quadro(); } catch (e) { el.querySelector('.dica').textContent = 'Não foi possível abrir a câmera. Digite o pedido que aparece no tablet.'; } })();
    }
    /* ---------- Listas para portaria (4.31.12 · salvas e registradas na 4.31.13) ---------- */
    var PORT_PADRAO = { responsaveis: [{ nome: 'Everton Miekusz Salgado de Vasconcellos', rg: '27.049.392-X', padrao: true }, { nome: 'Rachel Costa Lopes Fusco', rg: '23.653.469-5', padrao: true }], veiculos: [{ descricao: 'Renault / Logan / Preto', placa: 'PXZ-7305', padrao: true }] };
    var filtroPort = 'todas';
    function numTb(t) { return t ? String(t.etiqueta || t.nome.replace(/\D/g, '') || '').padStart(2, '0') : '?'; }
    function tbPorId(id) { return lista.filter(function (x) { return x.id === id; })[0]; }
    function ordTb(ids) { return ids.slice().sort(function (a, b) { return numTb(tbPorId(a)).localeCompare(numTb(tbPorId(b)), 'pt', { numeric: true }); }); }
    async function listasPortaria() {
      var b = area.querySelector('#tb-portl'); if (!b) return;
      var ls = [], pes = [];
      try { ls = await q(sb.from('tablet_listas_portaria').select('*').order('atualizado_em', { ascending: false }).limit(100)); }
      catch (e) { b.innerHTML = '<h2>Listas para portaria</h2><p class="dica">Falta rodar o SQL fase6_39 (listas salvas).</p>'; return; }
      try { pes = await q(sb.from('perfis').select('id,nome')); } catch (e) {}
      function pn(id) { var x = pes.filter(function (p) { return p.id === id; })[0]; return x ? String(x.nome).split(' ')[0] : ''; }
      var mont = ls.filter(function (x) { return x.situacao === 'montagem'; }), regs = ls.filter(function (x) { return x.situacao === 'registrada'; });
      contaAba('port', mont.length || null);
      var vis = filtroPort === 'montagem' ? mont : filtroPort === 'registradas' ? regs : ls;
      function curto(n) { var p = String(n || '').split(' '); return p[0] || ''; }
      b.innerHTML = '<div class="e3-topo"><h2>Listas para portaria</h2><button type="button" class="btn btn-pri" id="lp-nova">' + ui.icone('mais', 16) + 'Nova lista</button></div>' +
        '<p class="dica" style="margin:0 0 8px">Monte a lista aos poucos: ela fica salva até você decidir quais tablets vão. Depois baixe o PDF e registre (fica guardada como registro) ou apague.</p>' +
        '<div class="pt-filtros">' + [['todas', 'Todas', ls.length], ['montagem', 'Em montagem', mont.length], ['registradas', 'Registradas', regs.length]].map(function (c) { return '<button type="button" class="pt-chip' + (filtroPort === c[0] ? ' on' : '') + '" data-pf="' + c[0] + '">' + c[1] + ' <span class="pt-n">' + c[2] + '</span></button>'; }).join('') + '</div>' +
        (vis.length ? '<div class="tb-gr2">' + vis.map(function (x) {
          var m = x.situacao === 'montagem', ids = ordTb(x.tablets || []), mostra = ids.slice(0, 12);
          return '<article class="tb-c3" style="--c:' + (m ? '#e0a100' : '#3FA66B') + '">' + cab3('LISTA PARA PORTARIA', esc(x.empresa || 'Sem empresa'), seloT('TABLETS', ids.length, '')) +
            '<div class="tb3-st"><span class="tb3-pill">● ' + (m ? 'em montagem' : 'registrada') + '</span><span class="tb3-dica">' + (m ? (x.reaberta_em && x.reaberta_em >= (x.registrada_em || '') ? 'reaberta ' + dh(x.reaberta_em) + (pn(x.reaberta_por) ? ' · ' + esc(pn(x.reaberta_por)) : '') + ' · ' : '') + 'salva ' + dh(x.atualizado_em) + (pn(x.atualizado_por) ? ' · ' + esc(pn(x.atualizado_por)) : '') : 'registrada ' + dh(x.registrada_em) + (pn(x.registrada_por) ? ' · ' + esc(pn(x.registrada_por)) : '')) + '</span></div>' +
            (ids.length ? '<div class="lp-nums">' + mostra.map(function (id) { return '<span>' + esc(numTb(tbPorId(id))) + '</span>'; }).join('') + (ids.length > 12 ? '<span>+' + (ids.length - 12) + '</span>' : '') + '</div>' : '<div class="e3-av al">Nenhum tablet ainda.</div>') +
            '<div class="tb3-cor"><ul>' + li4('quem', 'RESPONSÁVEIS', esc((x.responsaveis || []).map(function (r) { return curto(r.nome); }).join(' · ') || '—')) + li4('ap', 'VEÍCULO', esc(x.veiculo ? (String(x.veiculo.descricao || '').split('/')[1] || x.veiculo.descricao || '').trim() + (x.veiculo.placa ? ' · ' + x.veiculo.placa : '') : 'Sem veículo')) + '</ul></div>' +
            '<div class="tb-ft tb3-ft">' + (m ? '<button type="button" class="e3-rej" data-lpa="' + x.id + '">Apagar</button><button type="button" data-lpe="' + x.id + '">Continuar</button><button type="button" data-lpp="' + x.id + '">Baixar PDF</button><button type="button" class="e3-lib" data-lpr="' + x.id + '">Registrar</button>'
              : '<button type="button" data-lpe="' + x.id + '">Ver</button><button type="button" data-lpp="' + x.id + '">Baixar PDF</button><button type="button" data-lpd="' + x.id + '">Duplicar</button><button type="button" data-lpo="' + x.id + '">Reabrir</button>') + '</div></article>';
        }).join('') + '</div>' : '<p class="dica vz">' + (ls.length ? 'Nada neste filtro.' : 'Nenhuma lista ainda. Toque em "Nova lista".') + '</p>');
      function achar(id) { return ls.filter(function (x) { return x.id === id; })[0]; }
      b.querySelector('#lp-nova').addEventListener('click', function () { listaPortaria(null); });
      b.querySelectorAll('[data-pf]').forEach(function (x) { x.addEventListener('click', function () { filtroPort = x.getAttribute('data-pf'); listasPortaria(); }); });
      b.querySelectorAll('[data-lpe]').forEach(function (x) { x.addEventListener('click', function () { listaPortaria(achar(x.getAttribute('data-lpe'))); }); });
      b.querySelectorAll('[data-lpp]').forEach(function (x) { x.addEventListener('click', function () { var l = achar(x.getAttribute('data-lpp')); pdfPortaria({ empresa: l.empresa, resp: l.responsaveis || [], vei: l.veiculo, tablets: ordTb(l.tablets || []) }); }); });
      b.querySelectorAll('[data-lpd]').forEach(function (x) { x.addEventListener('click', function () { var l = achar(x.getAttribute('data-lpd')); listaPortaria({ empresa: l.empresa, responsaveis: l.responsaveis, veiculo: l.veiculo, tablets: l.tablets, situacao: 'montagem' }); }); });
      b.querySelectorAll('[data-lpa]').forEach(function (x) { x.addEventListener('click', async function () {
        var l = achar(x.getAttribute('data-lpa'));
        if (!(await ui.confirmar('Apagar a lista de ' + (l.empresa || 'sem empresa') + '?', 'A lista em montagem será apagada. Os tablets não mudam em nada.', 'Apagar', 'Cancelar'))) return;
        try { var r = await sb.from('tablet_listas_portaria').delete().eq('id', l.id); if (r.error) throw r.error; ui.toast('Lista apagada.', 'ok'); listasPortaria(); } catch (e) { erro(e); }
      }); });
      b.querySelectorAll('[data-lpo]').forEach(function (x) { x.addEventListener('click', async function () {
        var l = achar(x.getAttribute('data-lpo'));
        if (!(await ui.confirmar('Reabrir a lista de ' + (l.empresa || 'sem empresa') + '?', 'Ela volta para "em montagem" e pode ser alterada. Fica anotado quem reabriu e quando. Depois, registre de novo.', 'Reabrir', 'Cancelar'))) return;
        try { var r = await sb.rpc('tablet_lista_reabrir', { p_id: l.id }); if (r.error) throw r.error; ui.toast('Lista reaberta.', 'ok'); await listasPortaria(); listaPortaria(Object.assign({}, l, { situacao: 'montagem' })); } catch (e) { erro(e); }
      }); });
      b.querySelectorAll('[data-lpr]').forEach(function (x) { x.addEventListener('click', function () { registrarPortaria(achar(x.getAttribute('data-lpr'))); }); });
    }
    async function registrarPortaria(l) {
      if (!l.empresa) { ui.toast('Abra a lista e digite a empresa antes de registrar.', 'erro'); return false; }
      if (!(l.tablets || []).length) { ui.toast('A lista não tem tablets.', 'erro'); return false; }
      if (!(await ui.confirmar('Registrar a lista de ' + l.empresa + '?', 'Ela fica guardada como registro de quais tablets foram e quem levou. Se precisar mudar depois, use "Reabrir".', 'Registrar', 'Cancelar'))) return false;
      try { var r = await sb.from('tablet_listas_portaria').update({ situacao: 'registrada', registrada_em: new Date().toISOString(), registrada_por: (await sb.auth.getUser()).data.user.id }).eq('id', l.id); if (r.error) throw r.error; ui.toast('Lista registrada.', 'ok'); listasPortaria(); return true; } catch (e) { erro(e); return false; }
    }
    async function listaPortaria(reg) {
      var cad = null; try { cad = (await q(sb.from('configuracoes').select('portaria').eq('id', 1)))[0].portaria; } catch (e) { ui.toast('Falta rodar o SQL fase6_38 (cadastro de responsáveis e veículos).', 'erro'); return; }
      cad = cad && cad.responsaveis ? cad : JSON.parse(JSON.stringify(PORT_PADRAO));
      var so = reg && reg.situacao === 'registrada', idL = reg && reg.id ? reg.id : null;
      var selR = {}, selV = null, sel = ordTb((reg && reg.tablets) || []), ativo = false, stream = null, ultimo = '', ultimoEm = 0, tSalvar = null, salvando = false, pend = false;
      if (reg) {   // responsáveis e veículo da lista: casa com o cadastro; se não estiver no cadastro, entra na lista mostrada
        (reg.responsaveis || []).forEach(function (r) { var i = cad.responsaveis.findIndex(function (c) { return c.nome === r.nome; }); if (i < 0) { cad.responsaveis.push({ nome: r.nome, rg: r.rg }); i = cad.responsaveis.length - 1; } selR[i] = true; });
        if (reg.veiculo) { var iv = cad.veiculos.findIndex(function (c) { return c.placa === reg.veiculo.placa && c.descricao === reg.veiculo.descricao; }); if (iv < 0) { cad.veiculos.push({ descricao: reg.veiculo.descricao, placa: reg.veiculo.placa }); iv = cad.veiculos.length - 1; } selV = iv; }
      } else {
        cad.responsaveis.forEach(function (r, i) { if (r.padrao) selR[i] = true; });
        cad.veiculos.forEach(function (v, i) { if (v.padrao && selV == null) selV = i; });
        if (selV == null && cad.veiculos.length) selV = 0;
      }
      var tb = tbPorId, num = numTb;
      var j = ui.janela({ titulo: so ? 'Lista registrada' : (idL ? 'Continuar lista para portaria' : 'Nova lista para portaria'), largura: 760, confirmarDescarte: false, corpo:
        (so ? '<div class="e3-av ok" style="margin:0 0 10px">Lista registrada em ' + dh(reg.registrada_em) + '. Para alterar, use "Reabrir" no card; para uma visita nova, "Duplicar".</div>' : '<p class="dica" style="margin:0 0 10px">Leia o QR da <b>etiqueta</b> de cada tablet (o mesmo de ligar). A lista se salva sozinha: pode fechar e continuar depois.</p>') +
        '<div class="lp-t">Empresa <span class="obrig">*</span></div><input class="entrada lp-emp" id="lp-emp" maxlength="120" placeholder="Nome da empresa que vai receber os tablets"' + (so ? ' disabled' : '') + '>' +
        '<div class="lp-g"><div><div class="lp-t">Responsáveis' + (so ? '' : ' <button type="button" class="lp-ed" data-ed="r">✎ Editar</button>') + '</div><div id="lp-r"></div></div>' +
        '<div><div class="lp-t">Veículo' + (so ? '' : ' <button type="button" class="lp-ed" data-ed="v">✎ Editar</button>') + '</div><div id="lp-v"></div></div></div>' +
        '<div class="lp-tbs"><div class="lp-t">Tablets da lista</div>' +
        (so ? '' : '<div class="lp-acoes"><button type="button" class="lp-scan" id="lp-ler"><span class="ic">📷</span><span><b>Ler etiquetas</b><small>Aponte a câmera para a etiqueta de cada tablet. Um atrás do outro.</small></span></button><select class="lp-mao" id="lp-mao"></select></div>' +
        '<div id="lp-cam" hidden><video id="lp-video" playsinline muted></video><canvas id="lp-cv" hidden></canvas><div id="lp-msg" class="lp-msg">Aponte para a etiqueta do tablet.</div><button type="button" class="btn" id="lp-parar">Concluir leitura</button></div>') +
        '<div id="lp-sel" class="lp-sel"></div></div>',
        botoes: so ? [{ texto: 'Fechar', acao: 'fechar' }, { texto: 'Baixar PDF', principal: true, aoClicar: function () { pdfPortaria(dados()); return false; } }]
          : [{ texto: 'Fechar', acao: 'fechar' }, { texto: 'Registrar', aoClicar: async function () { await salvarJa(); if (!idL) { ui.toast('Inclua pelo menos um tablet.', 'erro'); return false; } return await registrarPortaria(Object.assign({ id: idL }, linha())); } },
             { texto: 'Baixar PDF', principal: true, aoClicar: async function () { var d = dados(); if (!d.empresa) { ui.toast('Digite a empresa.', 'erro'); el.querySelector('#lp-emp').focus(); return false; } if (!d.tablets.length) { ui.toast('Inclua pelo menos um tablet.', 'erro'); return false; } await salvarJa(); pdfPortaria(d); return false; } }],
        aoFechar: function () { parar(); if (!so && pend) salvarJa(); listasPortaria(); } });
      var el = j.elemento;
      // cabeçalho no padrão das etiquetas, com o selo que conta os tablets
      el.querySelector('.janela').classList.add('lp-jan');
      el.querySelector('.janela-cab h2').innerHTML = '<img src="assets/img/gol_dark.png" alt=""><span><small>' + (so ? 'LISTA REGISTRADA' : idL ? 'CONTINUAR LISTA PARA PORTARIA' : 'NOVA LISTA PARA PORTARIA') + '</small>Relação de equipamentos</span>';
      el.querySelector('.janela-x').insertAdjacentHTML('beforebegin', '<span class="lp-selo"><small>TABLETS</small><i id="lp-n">0</i></span>');
      el.querySelector('.janela-pe').insertAdjacentHTML('afterbegin', '<span id="lp-salvo" class="lp-salvo"></span>');
      [].forEach.call(el.querySelectorAll('.janela-pe .btn'), function (b) { if (b.textContent === 'Registrar') b.classList.add('lp-reg'); });
      el.querySelector('#lp-emp').value = (reg && reg.empresa) || '';
      function dados() { return { empresa: el.querySelector('#lp-emp').value.trim(), resp: cad.responsaveis.filter(function (r, i) { return selR[i]; }).map(function (r) { return { nome: r.nome, rg: r.rg }; }), vei: selV == null ? null : { descricao: cad.veiculos[selV].descricao, placa: cad.veiculos[selV].placa }, tablets: sel.slice() }; }
      function linha() { var d = dados(); return { empresa: d.empresa, responsaveis: d.resp, veiculo: d.vei, tablets: d.tablets }; }
      function marcarSalvo(t) { var s = el.querySelector('#lp-salvo'); if (s) s.textContent = t; }
      function agendar() { if (so) return; pend = true; marcarSalvo('salvando…'); clearTimeout(tSalvar); tSalvar = setTimeout(salvarJa, 700); }
      async function salvarJa() {
        clearTimeout(tSalvar); if (so || !pend) return; if (salvando) { setTimeout(salvarJa, 300); return; }
        if (!idL && !sel.length && !el.querySelector('#lp-emp').value.trim()) { pend = false; marcarSalvo(''); return; }   // nada para salvar ainda
        salvando = true; pend = false;
        try {
          var lin = linha(), r;
          if (idL) r = await sb.from('tablet_listas_portaria').update(lin).eq('id', idL);
          else { r = await sb.from('tablet_listas_portaria').insert(lin).select('id').single(); if (!r.error) idL = r.data.id; }
          if (r.error) throw r.error;
          marcarSalvo('✓ salva às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
        } catch (e) { pend = true; marcarSalvo('não salvou'); erro(e); }
        salvando = false;
      }
      function pintarR() {
        el.querySelector('#lp-r').innerHTML = cad.responsaveis.length ? cad.responsaveis.map(function (r, i) { return '<label class="lp-op"><input type="checkbox" data-r="' + i + '"' + (selR[i] ? ' checked' : '') + (so ? ' disabled' : '') + '><span><b>' + esc(r.nome) + '</b><small>RG ' + esc(r.rg || '—') + '</small></span></label>'; }).join('') : '<p class="dica vz">Nenhum responsável cadastrado.</p>';
        el.querySelectorAll('[data-r]').forEach(function (c) { c.addEventListener('change', function () { selR[c.getAttribute('data-r')] = c.checked; agendar(); }); });
      }
      function pintarV() {
        el.querySelector('#lp-v').innerHTML = cad.veiculos.map(function (v, i) { return '<label class="lp-op"><input type="radio" name="lp-vv" data-v="' + i + '"' + (selV === i ? ' checked' : '') + (so ? ' disabled' : '') + '><span><b>' + esc(v.descricao) + '</b><small>Placa ' + esc(v.placa || '—') + '</small></span></label>'; }).join('') +
          '<label class="lp-op"><input type="radio" name="lp-vv" data-v="-1"' + (selV == null ? ' checked' : '') + (so ? ' disabled' : '') + '><span><b>Sem veículo</b><small>Os responsáveis vão por conta própria</small></span></label>';
        el.querySelectorAll('[data-v]').forEach(function (c) { c.addEventListener('change', function () { var k = +c.getAttribute('data-v'); selV = k < 0 ? null : k; agendar(); }); });
      }
      function pintarSel() {
        el.querySelector('#lp-n').textContent = sel.length;
        el.querySelector('#lp-sel').innerHTML = sel.length ? sel.map(function (id) { var t = tb(id); return '<span class="lp-mini" title="' + esc(((t && t.modelo) || '').replace(/^Samsung\s*/i, '')) + '"><small>TABLET</small><i>' + esc(num(t)) + '</i>' + (so ? '' : '<button type="button" data-tira="' + id + '" aria-label="Tirar o TABLET ' + esc(num(t)) + '">×</button>') + '</span>'; }).join('') : '<p class="dica vz" style="margin:4px 0 0">Nenhum tablet na lista ainda.</p>';
        el.querySelectorAll('[data-tira]').forEach(function (b) { b.addEventListener('click', function () { sel = sel.filter(function (x) { return x !== b.getAttribute('data-tira'); }); pintarSel(); agendar(); }); });
        var mao = el.querySelector('#lp-mao'); if (!mao) return;
        var fora = lista.filter(function (t) { return sel.indexOf(t.id) < 0; }).sort(function (a, b) { return num(a).localeCompare(num(b), 'pt', { numeric: true }); });
        mao.innerHTML = '<option value="">+ Incluir à mão</option>' + fora.map(function (t) { return '<option value="' + t.id + '">TABLET ' + esc(num(t)) + ' · ' + esc((t.modelo || '').replace(/^Samsung\s*/i, '')) + '</option>'; }).join('');
      }
      function incluir(id) { var t = tb(id); if (!t) return 'nao'; if (sel.indexOf(id) >= 0) return 'ja'; sel.push(id); sel = ordTb(sel); pintarSel(); agendar(); return 'ok'; }
      pintarR(); pintarV(); pintarSel();
      if (so) return;
      el.querySelector('#lp-emp').addEventListener('input', agendar);
      el.querySelector('#lp-mao').addEventListener('change', function (e) { if (e.target.value) incluir(e.target.value); });
      el.querySelectorAll('[data-ed]').forEach(function (b) { b.addEventListener('click', function () { editar(b.getAttribute('data-ed')); }); });
      function editar(tipo) {
        var R = tipo === 'r', itens = JSON.parse(JSON.stringify(R ? cad.responsaveis : cad.veiculos));
        var e = ui.janela({ titulo: R ? 'Responsáveis cadastrados' : 'Veículos cadastrados', largura: 620, corpo: '<p class="dica" style="margin:0 0 8px">Marque "padrão" para já vir marcado nas listas novas.</p><div id="ed-l"></div><button type="button" class="btn" id="ed-add" style="margin-top:8px">' + ui.icone('mais', 16) + 'Adicionar</button>',
          botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Salvar', principal: true, aoClicar: async function (f) {
            var novos = [].map.call(f.querySelectorAll('.ed-row'), function (r) { var a = r.querySelector('[data-a]').value.trim(), b2 = r.querySelector('[data-b]').value.trim(), p = r.querySelector('[data-p]').checked; return R ? { nome: a, rg: b2, padrao: p } : { descricao: a, placa: b2.toUpperCase(), padrao: p }; }).filter(function (x) { return R ? x.nome : x.descricao; });
            var c2 = JSON.parse(JSON.stringify(cad)); if (R) c2.responsaveis = novos; else c2.veiculos = novos;
            try { var r2 = await sb.from('configuracoes').update({ portaria: c2 }).eq('id', 1); if (r2.error) throw r2.error; } catch (er) { erro(er); return false; }
            var antes = dados(); cad = c2;
            if (R) { selR = {}; cad.responsaveis.forEach(function (x, i) { if (antes.resp.some(function (a) { return a.nome === x.nome; })) selR[i] = true; }); pintarR(); }
            else { selV = null; cad.veiculos.forEach(function (x, i) { if (antes.vei && x.placa === antes.vei.placa && selV == null) selV = i; }); if (selV == null && cad.veiculos.length) selV = 0; pintarV(); }
            agendar(); ui.toast('Cadastro salvo.', 'ok');
          } }] });
        var l = e.elemento.querySelector('#ed-l');
        function lin(x) { var d = document.createElement('div'); d.className = 'ed-row'; d.innerHTML = '<input class="entrada" data-a placeholder="' + (R ? 'Nome completo' : 'Marca / Modelo / Cor') + '" value="' + esc(R ? x.nome || '' : x.descricao || '') + '"><input class="entrada" data-b placeholder="' + (R ? 'RG' : 'Placa') + '" value="' + esc(R ? x.rg || '' : x.placa || '') + '" style="max-width:150px"><label class="ed-p"><input type="checkbox" data-p' + (x.padrao ? ' checked' : '') + '> padrão</label><button type="button" class="janela-x" aria-label="Remover">×</button>'; d.querySelector('.janela-x').addEventListener('click', function () { d.remove(); }); l.appendChild(d); }
        itens.forEach(lin); e.elemento.querySelector('#ed-add').addEventListener('click', function () { lin({}); });
      }
      // câmera: lê uma etiqueta atrás da outra
      var video = el.querySelector('#lp-video'), canvas = el.querySelector('#lp-cv'), c2d = canvas.getContext('2d', { willReadFrequently: true }), det = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null, msgT;
      function msg(t, cls) { var m = el.querySelector('#lp-msg'); m.textContent = t; m.className = 'lp-msg ' + (cls || ''); clearTimeout(msgT); msgT = setTimeout(function () { m.textContent = 'Aponte para a próxima etiqueta.'; m.className = 'lp-msg'; }, 2200); }
      function parar() { ativo = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; var c = el.querySelector('#lp-cam'); if (c) c.hidden = true; }
      function achou(txt) {
        var agora = Date.now(); if (txt === ultimo && agora - ultimoEm < 2500) return; ultimo = txt; ultimoEm = agora;
        var mt = String(txt || '').match(/[?&]t=([0-9a-f-]{36})/i); if (!mt) { msg('Este QR não é de etiqueta de tablet.', 'al'); return; }
        var r = incluir(mt[1]), t = tb(mt[1]);
        if (r === 'ok') { msg('✓ TABLET ' + num(t) + ' entrou na lista', 'ok'); if (navigator.vibrate) navigator.vibrate(80); }
        else if (r === 'ja') msg('TABLET ' + num(t) + ' já está na lista', 'al'); else msg('Etiqueta de um tablet que não está cadastrado.', 'al');
      }
      async function quadro() {
        if (!ativo || !document.body.contains(video)) return;
        try { if (video.readyState >= 2) {
          if (det) { var cs = await det.detect(video); if (cs[0]) achou(cs[0].rawValue); }
          else if (window.jsQR) { var w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 640 / w); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c2d.drawImage(video, 0, 0, canvas.width, canvas.height); var img = c2d.getImageData(0, 0, canvas.width, canvas.height), rq = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' }); if (rq) achou(rq.data); }
        } } catch (e) {}
        setTimeout(quadro, 180);
      }
      el.querySelector('#lp-ler').addEventListener('click', async function () {
        if (ativo) return; el.querySelector('#lp-cam').hidden = false;
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; await video.play(); ativo = true; quadro(); }
        catch (e) { el.querySelector('#lp-msg').textContent = 'Não foi possível abrir a câmera. Permita o uso da câmera ou inclua os tablets à mão.'; }
      });
      el.querySelector('#lp-parar').addEventListener('click', parar);
    }
    async function pdfPortaria(d) {
      if (!d.empresa) { ui.toast('A lista não tem empresa.', 'erro'); return; }
      if (!d.tablets.length) { ui.toast('A lista não tem tablets.', 'erro'); return; }
      try {
        var P = window.CF.pdf, doc = await P.novo(), im = await Promise.all([P.imagem('assets/img/kolping_light.png'), P.imagem('assets/img/gol_light.png')]);
        var W = 210, M = 14, y, emp = d.empresa, resp = d.resp || [], vei = d.vei, sel = d.tablets, tb = tbPorId, num = numTb;
        var agora = new Date(), quando = agora.toLocaleDateString('pt-BR') + ' ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        function img(o, x, yy, h, dir) { if (!o) return; var w = o.w * h / o.h; doc.addImage(o.url, o.tipo, dir ? x - w : x, yy, w, h); }
        function rod() { doc.setDrawColor('#ece6e2'); doc.setLineWidth(0.3); doc.line(M, 279, W - M, 279);
          doc.setFont('P', 'normal'); doc.setFontSize(7.5); doc.setTextColor('#8a7f7a'); doc.text('Lista gerada pela Classificação Final em ' + quando, M, 290.5);
          doc.setFont('P', 'bold'); doc.setFontSize(8); doc.setTextColor('#231f1f'); doc.text('Kolping Estadual de São Paulo', W - M, 283, { align: 'right' });
          doc.setFont('P', 'normal'); doc.setTextColor('#6a605c'); doc.text('R. Rio Branco, 36 · Cohab II · Carapicuíba - SP', W - M, 286.8, { align: 'right' }); doc.text('CEP 06326-030 · (11) 4183-6018', W - M, 290.5, { align: 'right' }); }
        function cab() { img(im[0], M, 12, 11); img(im[1], W - M, 10.5, 14, true); doc.setDrawColor('#ee7330'); doc.setLineWidth(0.9); doc.line(M, 27, W - M, 27); }
        var COLS = [[M, 7, '#'], [M + 7, 25, 'TABLET'], [M + 32, 44, 'MODELO (SAMSUNG)'], [M + 76, 38, 'IMEI / Nº DE SÉRIE'], [M + 114, W - 2 * M - 114, 'CONTA (E-MAIL)']];
        function cabTab() { doc.setFillColor('#2d2626'); doc.rect(M, y, W - 2 * M, 8, 'F'); doc.setFont('P', 'bold'); doc.setFontSize(7); doc.setTextColor('#ffffff'); COLS.forEach(function (c) { doc.text(c[2], c[0] + 2, y + 5.2); }); y += 8; }
        // tudo numa folha A4: o quadro fica em duas colunas e as linhas da tabela se ajustam à quantidade de tablets
        cab(); y = 36;
        doc.setFont('P', 'bold'); doc.setFontSize(15); doc.setTextColor('#231f1f'); doc.text('Relação de equipamentos', M, y);
        doc.setFont('P', 'normal'); doc.setFontSize(9); doc.setTextColor('#6a605c'); doc.text('Projeto Gol Jovens Talentos · tablets usados na aplicação dos testes', M, y + 5);
        doc.setFont('P', 'bold'); doc.setFontSize(12); doc.setTextColor('#e0631f'); doc.text('Total: ' + sel.length + ' tablet' + (sel.length > 1 ? 's' : ''), W - M, y, { align: 'right' });
        y += 9;
        var linhasR = Math.max(1, resp.length), hBox = 6 + 9.5 + 1.5 + 4.5 + linhasR * 4.6 + 3, y0 = y, X2 = M + 112;
        doc.setDrawColor('#e3dcd8'); doc.setLineWidth(0.3); doc.roundedRect(M, y, W - 2 * M, hBox, 2.5, 2.5, 'S');
        function rot(t, x, yy) { doc.setFont('P', 'bold'); doc.setFontSize(6.5); doc.setTextColor('#8a7f7a'); doc.text(t, x, yy); }
        function par(a, b, x, yy) { doc.setFont('P', 'bold'); doc.setFontSize(9.5); doc.setTextColor('#231f1f'); doc.text(a, x, yy); if (b) { var w = doc.getTextWidth(a); doc.setFont('P', 'normal'); doc.setFontSize(8.5); doc.setTextColor('#4a413d'); doc.text(' – ' + b, x + w, yy); } }
        var ya = y + 5.5; rot('EMPRESA', M + 5, ya); par(emp, '', M + 5, ya + 4.6);
        var yb = ya + 11; rot('RESPONSÁVEIS PELOS EQUIPAMENTOS', M + 5, yb); if (resp.length) resp.forEach(function (r, k) { par(r.nome, r.rg ? 'RG ' + r.rg : '', M + 5, yb + 4.6 + k * 4.6); }); else par('—', '', M + 5, yb + 4.6);
        rot('VEÍCULO', X2, yb); if (vei) { par(vei.descricao, '', X2, yb + 4.6); if (vei.placa) { doc.setFont('P', 'normal'); doc.setFontSize(8.5); doc.setTextColor('#4a413d'); doc.text('Placa ' + vei.placa, X2, yb + 9.2); } } else par('Sem veículo', '', X2, yb + 4.6);
        y = y0 + hBox + 4;
        var fimTab = 276, hCab = 7, n = sel.length, rh = Math.max(4.1, Math.min(8.5, (fimTab - y - hCab) / n)), fs = rh >= 7 ? 8.5 : rh >= 5.5 ? 7.5 : 6.6;
        doc.setFillColor('#2d2626'); doc.rect(M, y, W - 2 * M, hCab, 'F'); doc.setFont('P', 'bold'); doc.setFontSize(6.8); doc.setTextColor('#ffffff');
        COLS.forEach(function (c) { doc.text(c[2], c[0] + 2, y + 4.6); });
        y += hCab;
        sel.forEach(function (id, i) {
          if (y + rh > fimTab + 0.5) { rod(); doc.addPage(); cab(); y = 34; }   // só acontece com muitos tablets (mais de ~45)
          var t = tb(id) || { nome: '?' }; if (i % 2) { doc.setFillColor('#faf7f5'); doc.rect(M, y, W - 2 * M, rh, 'F'); }
          doc.setDrawColor('#ece6e2'); doc.setLineWidth(0.15); doc.line(M, y + rh, W - M, y + rh);
          var yy = y + rh / 2 + fs * 0.12; doc.setFont('P', 'normal'); doc.setFontSize(fs); doc.setTextColor('#231f1f'); doc.text(String(i + 1), COLS[0][0] + 2, yy);
          doc.setFont('P', 'bold'); doc.setTextColor('#e0631f'); doc.text('TABLET ' + num(t), COLS[1][0] + 2, yy);
          doc.setFont('P', 'normal'); doc.setTextColor('#231f1f'); doc.text(doc.splitTextToSize((t.modelo || '—').replace(/^Samsung\s*/i, ''), COLS[2][1] - 3)[0], COLS[2][0] + 2, yy);
          doc.setFontSize(fs - 0.4); doc.text(t.imei ? 'IMEI ' + t.imei : (t.numero_serie ? 'Série ' + t.numero_serie : '—'), COLS[3][0] + 2, yy);
          doc.setFontSize(fs - 0.9); doc.setTextColor('#4a413d'); doc.text(t.email_conta || '—', COLS[4][0] + 2, yy);
          y += rh;
        });
        rod();
        P.baixar(doc.output('blob'), P.nomeArquivo(['Relacao de equipamentos', emp], 'pdf'));
        ui.toast('PDF baixado.', 'ok');
      } catch (e) { erro(e); }
    }
    /* ---------- Modo de testes do app ---------- */
    async function modoBox() {
      var b = area.querySelector('#tb-modo'), lig = false;
      try { lig = (await q(sb.from('configuracoes').select('modo_testes_app').limit(1)))[0].modo_testes_app; } catch (e) {}
      b.style.setProperty('--c', lig ? '#ee7330' : '#8a8486'); b.innerHTML = cab3('DEMONSTRAÇÃO', 'Modo de testes do app', seloT('ESTÁ', lig ? 'ligado' : 'desligado', lig ? 'e3-on' : 'e3-cz')) + '<div class="e3-bx"><p class="dica" style="margin:0 0 10px">Com ele ligado, qualquer computador ou celular abre <code>' + esc(urlApp) + '?teste</code> e vê a tela do crachá e os testes com <b>dados fictícios</b> (TEST-01 e TEST-02). Nada é enviado e nenhum dado real aparece.</p>' +
        '<label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="tb-modo-v"' + (lig ? ' checked' : '') + '> Modo de testes ' + (lig ? 'ligado' : 'desligado') + '</label></div>';
      b.querySelector('#tb-modo-v').addEventListener('change', async function (e) { try { var r = await sb.rpc('tablet_modo_testes', { p_ligado: e.target.checked }); if (r.error) throw r.error; ui.toast(e.target.checked ? 'Modo de testes ligado.' : 'Modo de testes desligado.', 'ok'); modoBox(); historico(); } catch (er) { ui.toast(api.traduzErro(er), 'erro'); modoBox(); } });
    }
    /* ---------- Histórico ---------- */
    var filtroHist = null;
    // Q4 · Fotos tiradas no tablet, aguardando aprovação
    async function fotosTablet() {
      var b = area.querySelector('#tb-fotos'), fs = [];
      try { fs = await q(sb.from('tablet_fotos').select('id,participacao_id,tablet_id,tirada_por,imagem,tirada_em').eq('situacao', 'pendente').order('tirada_em')); } catch (e) { b.innerHTML = '<h2>Fotos para aprovar</h2><p class="dica">Falta rodar o SQL da Q4 (fase6_25).</p>'; return; }
      contaAba('fotos', fs.length || null);
      if (!fs.length) { b.innerHTML = '<h2>Fotos para aprovar</h2><p class="dica vz">Nenhuma foto esperando. As fotos tiradas no tablet (com o PIN de um avaliador) aparecem aqui antes de entrar no cadastro.</p>'; return; }
      var parts = [], pes = [];
      try { parts = await q(sb.from('participacoes').select('id,jovem_id,jovens(nome)').in('id', fs.map(function (f) { return f.participacao_id; }))); } catch (e) {}
      try { pes = await window.CF.dados.pessoas.listar(); } catch (e) {}
      function pt(id) { return parts.filter(function (x) { return x.id === id; })[0] || {}; }
      function quem(id) { var x = pes.filter(function (y) { return y.id === id; })[0]; return x ? x.nome : '—'; }
      function tbn2(id) { var t = lista.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : '—'; }
      b.innerHTML = '<h2>Fotos para aprovar · ' + fs.length + '</h2><p class="dica" style="margin:0 0 10px">Tiradas no tablet por um avaliador identificado pelo PIN. "Usar no cadastro" coloca a foto no jovem; "Recusar" descarta.</p><div class="tb-gr2">' +
        fs.map(function (f) { var pa = pt(f.participacao_id); return '<article class="tb-c3" style="--c:#ee7330">' + cab3('FOTO PARA APROVAR', esc((pa.jovens && pa.jovens.nome) || '—'), selo3(nTb(f.tablet_id))) +
          '<div class="e3-foto"><img src="data:image/jpeg;base64,' + f.imagem + '" alt="Foto de ' + esc((pa.jovens && pa.jovens.nome) || 'jovem') + '"></div>' +
          '<div class="tb3-cor"><ul>' + li4('quem', 'TIRADA POR', esc(quem(f.tirada_por))) + li4('rel', 'QUANDO', dh(f.tirada_em)) + '</ul></div>' +
          '<div class="tb-ft tb3-ft"><button type="button" class="e3-rej" data-fr="' + f.id + '">Recusar</button><button type="button" class="e3-lib" data-fa="' + f.id + '">Usar no cadastro</button></div></article>'; }).join('') + '</div>';
      b.querySelectorAll('[data-fa],[data-fr]').forEach(function (bt) { bt.addEventListener('click', async function () {
        var id = bt.getAttribute('data-fa') || bt.getAttribute('data-fr'), ap = bt.hasAttribute('data-fa'), f = fs.filter(function (x) { return x.id === id; })[0];
        try {
          if (ap) { var bin = atob(f.imagem), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            await window.CF.dados.jovens.salvarFoto(pt(f.participacao_id).jovem_id, new File([u8], 'foto.jpg', { type: 'image/jpeg' })); }
          await q(sb.rpc('tablet_foto_decidir', { p_id: id, p_aprovar: ap })); ui.toast(ap ? 'Foto colocada no cadastro.' : 'Foto recusada.', 'ok'); fotosTablet();
        } catch (e) { erro(e); }
      }); });
    }
    var catHist = 'todos';
    function catDe(h) { var a = ui.normalizar((h.acao || '') + ' ' + (h.detalhe || '')); return /desativ/.test(a) ? 'desat' : /codigo/.test(a) ? 'cod' : /modo|pin/.test(a) ? 'conf' : /liberad|ligad|rejeitad|reativ|pedido/.test(a) ? 'lib' : 'outros'; }
    async function historico() {
      var b = area.querySelector('#tb-hist'), hs = [], pessoas = [];
      try { hs = await q(sb.from('tablet_historico').select('*').order('em', { ascending: false }).limit(80)); } catch (e) { b.innerHTML = ''; return; }
      try { pessoas = await q(sb.from('perfis').select('id,nome')); } catch (e) {}
      function pn(id) { var x = pessoas.filter(function (p) { return p.id === id; })[0]; return x ? x.nome : (id ? '—' : 'o próprio tablet'); }
      function tn(id) { var t = lista.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : ''; }
      if (filtroHist) hs = hs.filter(function (h) { return h.tablet_id === filtroHist; });
      var CAT = [['todos', 'Todos'], ['lib', 'Liberações'], ['cod', 'Códigos'], ['desat', 'Desativações'], ['conf', 'Configurações'], ['outros', 'Outros']];
      var CORH = { lib: '#3FA66B', cod: '#ee7330', desat: '#D9534F', conf: '#8a8486', outros: '#8b6fd6' };
      var vis = catHist === 'todos' ? hs : hs.filter(function (h) { return catDe(h) === catHist; });
      b.innerHTML = '<h2>Histórico dos tablets' + (filtroHist ? ' · ' + esc(tn(filtroHist)) + ' <button type="button" class="btn btn-p" id="tb-hist-todos">Ver todos</button>' : '') + '</h2>' +
        '<div class="pt-filtros">' + CAT.map(function (c) { var n = c[0] === 'todos' ? hs.length : hs.filter(function (h) { return catDe(h) === c[0]; }).length; return n || c[0] === 'todos' ? '<button type="button" class="pt-chip' + (catHist === c[0] ? ' on' : '') + '" data-hc="' + c[0] + '">' + c[1] + ' <span class="pt-n">' + n + '</span></button>' : ''; }).join('') + '</div>' +
        (vis.length ? '<div class="e3-hl">' + vis.map(function (h) { var n = h.tablet_id ? nTb(h.tablet_id) : '';
          return '<div class="e3-hr" style="--c:' + CORH[catDe(h)] + '">' + (n ? '<span class="e3-ms"><small>TABLET</small><i>' + esc(n) + '</i></span>' : '<span class="e3-ms sis"><small>GERAL</small><i>app</i></span>') +
            '<div class="e3-ha"><b>' + esc(h.acao) + '</b>' + (h.detalhe ? '<small>' + esc(h.detalhe) + '</small>' : '') + '</div><div class="e3-hq">' + esc(pn(h.por)) + '</div><div class="e3-hw">' + dh(h.em) + '</div></div>'; }).join('') + '</div>' : '<p class="dica vz">Nada registrado neste filtro.</p>');
      var vt = b.querySelector('#tb-hist-todos'); if (vt) vt.addEventListener('click', function () { filtroHist = null; historico(); });
      b.querySelectorAll('[data-hc]').forEach(function (x) { x.addEventListener('click', function () { catHist = x.getAttribute('data-hc'); historico(); }); });
    }
    area.querySelector('#tb-qr').addEventListener('click', lerQR);
    area.querySelector('#tb-port').addEventListener('click', function () { listaPortaria(null); });
    area.querySelector('#tb-etq').addEventListener('click', etiquetas);
    modoBox(); pedidos(); fotosTablet();
    var pedTimer = setInterval(function () { if (!document.body.contains(area.querySelector('#tb-ped'))) { clearInterval(pedTimer); return; } pedidos(); }, 20000);
    // Resultados recebidos (últimos 200) com "Ver respostas"
    async function resultados() {
      var box = area.querySelector('#tb-res'), rs = [];
      try {
        rs = await q(sb.from('tablet_resultados').select('id,participacao_id,teste_id,tablet_id,pontos,total,nota,inicio,fim,tempo_seg,por_tempo,situacao,motivo,recebido_em,respostas,versao,saidas,inicio_srv,refazer_motivo,decisao_motivo,decidido_em').order('recebido_em', { ascending: false }).limit(200));
      } catch (e) { box.innerHTML = '<h2>Resultados recebidos dos tablets</h2><p class="dica vz">Ainda não há resultados (ou falta rodar o SQL da T2).</p>'; return; }
      if (!rs.length) { box.innerHTML = '<h2>Resultados recebidos dos tablets</h2><p class="dica vz">Nenhum resultado recebido ainda. Eles aparecem aqui assim que os tablets enviam.</p>'; return; }
      var pids = rs.map(function (r) { return r.participacao_id; }).filter(Boolean), tids = rs.map(function (r) { return r.teste_id; }).filter(Boolean);
      var parts = [], tests = [], tvs = [];
      try { parts = await q(sb.from('participacoes').select('id,codigo,jovem_id,jovens(nome)').in('id', pids)); } catch (e) {}
      try { tests = await q(sb.from('testes').select('id,nome').in('id', tids)); } catch (e) {}
      try { tvs = await q(sb.from('teste_tablet_versoes').select('teste_id,versao,estrutura').in('teste_id', tids)); } catch (e) {}
      function nm(r) { var p = parts.filter(function (x) { return x.id === r.participacao_id; })[0]; return p ? ((p.jovens && p.jovens.nome) || '') + ' · ' + (p.codigo || '') : '—'; }
      function tn(id) { var t = tests.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : '—'; }
      function tbn(id) { var t = lista.filter(function (x) { return x.id === id; })[0]; return t ? t.nome : '—'; }
      var COR = { gravado: '#3FA66B', repetido: '#e0a100', recusado: '#D9534F', conflito: '#e0a100', substituido: '#8a8486', descartado: '#8a8486', anulado: '#D9534F' },
        NOME = { gravado: 'Nota lançada', repetido: 'Repetido', recusado: 'Não lançado', conflito: '⚠ Conflito', substituido: 'Substituído (refeito)', descartado: 'Descartado', anulado: 'Anulado' };
      var conf = rs.filter(function (r) { return r.situacao === 'conflito'; }), refs = rs.filter(function (r) { return r.situacao === 'substituido' || r.refazer_motivo; });
      contaAba('res', conf.length || null);
      var sub = box.getAttribute('data-sub') || (conf.length ? 'conf' : 'rec');
      var SUBS = [['rec', 'Recebidos'], ['conf', '⚠ Conflitos' + (conf.length ? ' · ' + conf.length : '')], ['ref', 'Refeitos' + (refs.length ? ' · ' + refs.length : '')]];
      var subNav = '<div class="pt-filtros">' + SUBS.map(function (x) { return '<button type="button" class="pt-chip' + (sub === x[0] ? ' on' : '') + '" data-sub="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
      function hm(d) { return d ? new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'; }
      if (sub === 'conf') {
        var grupos = {}; conf.forEach(function (r) { var k = r.participacao_id + '|' + r.teste_id; (grupos[k] = grupos[k] || []).push(r); });
        box.innerHTML = '<h2>Resultados recebidos dos tablets</h2>' + subNav + (Object.keys(grupos).length ? '<div class="tb-gr2">' + Object.keys(grupos).map(function (k) {
          var g = grupos[k];
          return '<article class="tb-c3 tb-conf" style="--c:#e0a100" data-gk="' + k + '">' + cab3('⚠ CONFLITO', esc(tn(g[0].teste_id)), seloT(g.length > 2 ? g.length : 'DOIS', 'tablets', 'e3-cz')) + '<div class="e3-av al">A nota fica parada até a decisão. O processo não pode ser liberado com conflito em aberto.</div><div class="tb3-cor"><ul>' + li4('quem', 'JOVEM', esc(nm(g[0]))) + '</ul></div><div class="tb-conf-op e3-ops">' +
            g.map(function (r) { return '<label class="tb-op"><input type="radio" name="op-' + k + '" value="' + r.id + '"><span><b>' + esc(tbn(r.tablet_id)) + '</b><br>começou ' + hm(r.inicio_srv || r.inicio) + (r.inicio_srv ? '' : ' <small>(relógio sem acerto)</small>') + ' · terminou ' + hm(r.fim) + '<br>' + (r.pontos == null ? '—' : r.pontos + ' de ' + r.total + ' pontos') + ' · nota ' + (r.nota == null ? '—' : r.nota) + '</span></label>'; }).join('') +
            '<label class="tb-op"><input type="radio" name="op-' + k + '" value="anular"><span><b>Anular os dois</b><br>o teste fica com a nota mínima</span></label></div>' +
            '<label class="campo e3-mot"><span>Motivo da decisão <span class="obrig">*</span></span><input class="entrada" data-mot maxlength="300"></label><div class="tb-ft tb3-ft"><button type="button" class="e3-lib" data-decidir="' + k + '">Confirmar decisão</button></div></article>';
        }).join('') + '</div>' : '<p class="dica vz">Nenhum conflito. 🎉</p>');
      } else if (sub === 'ref') {
        box.innerHTML = '<h2>Resultados recebidos dos tablets</h2>' + subNav + (refs.length ? '<div class="tb-gr2">' +
          refs.map(function (r) { var c = COR[r.situacao] || '#8a8486'; return '<article class="tb-c3" style="--c:' + c + '">' + cab3('REFEITO', esc(tn(r.teste_id)), selo3(nTb(r.tablet_id))) +
            '<div class="tb3-st"><span class="tb3-pill">● ' + (NOME[r.situacao] || r.situacao) + '</span><span class="tb3-dica">' + dh(r.fim) + '</span></div>' +
            '<div class="tb3-cor"><ul>' + li4('quem', 'JOVEM', esc(nm(r))) + li4('txt', 'JUSTIFICATIVA', esc(r.refazer_motivo || r.motivo || '—')) + '</ul></div></article>'; }).join('') + '</div>' : '<p class="dica vz">Nenhum teste refeito.</p>');
      }
      box.querySelectorAll('[data-sub]').forEach(function (b) { b.addEventListener('click', function () { box.setAttribute('data-sub', b.getAttribute('data-sub')); resultados(); }); });
      box.querySelectorAll('[data-decidir]').forEach(function (b) { b.addEventListener('click', async function () {
        var sec = b.closest('[data-gk]'), k = sec.getAttribute('data-gk').split('|'), op = sec.querySelector('input[type=radio]:checked'), mot = sec.querySelector('[data-mot]').value.trim();
        if (!op) { ui.toast('Escolha qual resultado vale (ou anular).', 'erro'); return; }
        if (!mot) { ui.toast('Escreva o motivo da decisão.', 'erro'); return; }
        try { await q(sb.rpc('tablet_conflito_decidir', { p_participacao: k[0], p_teste: k[1], p_manter: op.value === 'anular' ? null : op.value, p_motivo: mot })); ui.toast('Decisão registrada.', 'ok'); resultados(); } catch (e) { erro(e); }
      }); });
      if (sub !== 'rec') return;
      rs = rs.filter(function (r) { return r.situacao !== 'conflito'; });
      var lim = box.getAttribute('data-todos') ? rs.length : 48;
      function tempo(r) { return r.tempo_seg != null ? Math.floor(r.tempo_seg / 60) + ' min ' + ('0' + (r.tempo_seg % 60)).slice(-2) + ' s' + (r.por_tempo ? ' · terminou por tempo' : '') : '—'; }
      box.innerHTML = '<h2>Resultados recebidos dos tablets</h2>' + subNav + '<p class="dica" style="margin:0 0 8px">A nota de cada teste entra sozinha no teste do jovem (Avaliar). "Repetido": o jovem já tinha feito o teste, vale o primeiro.</p>' +
        (rs.length ? '<div class="tb-gr2">' + rs.slice(0, lim).map(function (r, i) { var c = COR[r.situacao] || '#8a8486';
          return '<article class="tb-c3" style="--c:' + c + '">' + cab3('RESULTADO', esc(tn(r.teste_id)), selo3(nTb(r.tablet_id))) +
            '<div class="tb3-st"><span class="tb3-pill">● ' + (NOME[r.situacao] || r.situacao) + '</span><span class="tb3-dica">recebido ' + dh(r.recebido_em) + '</span></div>' +
            '<div class="e3-nota"><b>' + (r.nota == null ? '—' : String(r.nota).replace('.', ',')) + '</b><span>nota · ' + (r.pontos == null ? '—' : r.pontos + ' de ' + r.total + ' pontos') + '</span></div>' +
            (r.motivo ? '<div class="e3-av al">' + esc(r.motivo) + '</div>' : '') +
            '<div class="tb3-cor"><ul>' + li4('quem', 'JOVEM', esc(nm(r))) + li4('rel', 'TEMPO', tempo(r)) + '</ul></div>' +
            '<div class="tb-ft tb3-ft"><button type="button" data-vr="' + i + '">Ver respostas</button></div></article>';
        }).join('') + '</div>' + (rs.length > lim ? '<div class="tt-add"><button type="button" class="btn" id="tb-res-todos">Mostrar todos (' + rs.length + ')</button></div>' : '') : '<p class="dica vz">Nenhum resultado fora dos conflitos.</p>');
      var bt = box.querySelector('#tb-res-todos'); if (bt) bt.addEventListener('click', function () { box.setAttribute('data-todos', '1'); resultados(); });
      box.querySelectorAll('[data-vr]').forEach(function (b) { b.addEventListener('click', function () {
        var r = rs[+b.getAttribute('data-vr')], v = tvs.filter(function (x) { return x.teste_id === r.teste_id && x.versao === r.versao; })[0], est = (v && v.estrutura) || { partes: [] }, M = window.CF.testesMotor;
        var h = '<p style="margin:0 0 10px"><b>' + esc(nm(r)) + '</b> · ' + esc(tn(r.teste_id)) + ' · versão ' + (r.versao || '?') + '<br>Nota <b>' + r.nota + '</b> · ' + r.pontos + ' de ' + r.total + ' pontos · início ' + (r.inicio ? new Date(r.inicio).toLocaleTimeString('pt-BR') : '—') + ' · fim ' + (r.fim ? new Date(r.fim).toLocaleTimeString('pt-BR') : '—') + '</p>' +
          ((r.saidas || []).length ? '<div class="aviso">🚩 Saiu do app ' + r.saidas.length + ' vez(es) durante o teste.</div>' : '');
        (est.partes || []).forEach(function (p, pi) {
          var rr = (r.respostas || {})[pi] || {};
          if (p.tipo === 'contar') h += '<div class="tabela-rolar"><table class="tabela"><thead><tr><th>Linha</th><th>Resposta</th><th>Gabarito</th><th></th></tr></thead><tbody>' + (p.linhas || []).map(function (l, k) { var x = rr[k], ok = x != null && String(x).trim().toUpperCase() === String(l.gabarito).trim().toUpperCase(); return '<tr><td>' + (k + 1) + ' · ' + esc((l.original || [])[0] || '') + '</td><td>' + (x == null ? '<span class="dica">em branco</span>' : esc(x)) + '</td><td>' + esc(l.gabarito) + '</td><td>' + (ok ? '✓' : '✗') + '</td></tr>'; }).join('') + '</tbody></table></div>';
          else if (p.tipo === 'aberta') h += '<div class="card bloco"><b>' + esc(p.pergunta || 'Resposta aberta') + '</b><p style="white-space:pre-line;margin:8px 0 0">' + (rr.texto ? esc(rr.texto) : '<span class="dica">em branco</span>') + '</p></div>';
          else if (p.tipo === 'marcar') h += '<div class="tabela-rolar"><table class="tabela"><thead><tr><th>Bloco</th><th>Marcou</th><th>Diferenças certas</th></tr></thead><tbody>' + (p.blocos || []).map(function (bl, k) { var m = Object.keys(rr[k] || {}).filter(function (c) { return rr[k][c]; }); return '<tr><td>' + (k + 1) + '</td><td>' + (m.join(', ') || '<span class="dica">nada</span>') + '</td><td>' + (M ? M.diferencas(bl).join(', ') : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
        });
        ui.janela({ titulo: 'Respostas do tablet', largura: 760, corpo: h, botoes: [{ texto: 'Fechar', acao: 'fechar' }] });
      }); });
    }
    async function carregar(soLista) { try { lista = await q(sb.from('tablets').select('*').order('nome')); await carregarUso(); desenhar(); if (soLista) return; resultados(); historico(); pedidos(); listasPortaria(); } catch (e) { area.querySelector('#tb-lista').innerHTML = '<div class="aviso aviso-erro">' + esc(api.traduzErro(e)) + '</div>'; } }
    var buscaTb = '';
    // atualiza sozinho: lista a cada 30 s e o tempo que falta a cada segundo (só com a tela aberta)
    var tAtu = setInterval(function () {
      if (!document.body.contains(area.querySelector('#tb-lista'))) { clearInterval(tAtu); clearInterval(tSeg); return; }
      if (!document.hidden && abaTb === 'lista' && !document.querySelector('.janela')) carregar(true);
    }, 30000);
    var tSeg = setInterval(function () { area.querySelectorAll('[data-fim]').forEach(function (e) { e.textContent = falta(e.getAttribute('data-fim')); }); }, 1000);
    function situacao(x) {
      if (!x.ativo) return ['Desativado', 'nao', '#8a8486'];
      if (!x.ligado_em) return ['Aguardando ligar', 'neu', '#e0a100'];
      if (x.pendentes > 0) return ['Envio pendente', 'neu', '#ee7330'];
      if (x.ultima_conexao && (Date.now() - new Date(x.ultima_conexao)) > 7 * 864e5) return ['Sem conexão', 'nao', '#D9534F'];
      return ['Pronto', 'ok', '#3FA66B'];
    }
    var filtroTb = 'todos'; try { filtroTb = localStorage.getItem('cf_tb_filtro') || 'todos'; } catch (e) {}
    function verMenor(a, b) { a = String(a || '0').split('.').map(Number); b = String(b || '0').split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); } return false; }
    function appAntigo(x) { var atual = (window.CF_CONFIG || {}).versaoAppTablet; return x.ativo && atual && x.versao_app && verMenor(x.versao_app, atual); }
    var IC3 = { imei: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>', serie: '<path d="M4 7h16M4 12h16M4 17h10"/>', email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>' };
    function li3(i, rot, v, mail) { return '<li><svg viewBox="0 0 24 24">' + IC3[i] + '</svg><div><em>' + rot + '</em><b' + (mail ? ' class="mail"' : '') + '>' + esc(v) + '</b></div></li>'; }
    var qrCache = {};
    function qrMini(id) {   // o mesmo QR da etiqueta (abre o app neste tablet)
      if (qrCache[id]) return qrCache[id];
      if (typeof window.qrcode !== 'function') return '';
      var base = location.href.replace(/#.*$/, '').replace(/[^/]*$/, ''), q = window.qrcode(0, 'M'); q.addData(base + 'testes/?t=' + id); q.make();
      return (qrCache[id] = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }));
    }
    function modeloLegivel(x) {
      var m = String(x.modelo || ''), sys = String(x.sistema || '');
      if (!/mozilla|applewebkit/i.test(m)) return m || 'modelo não informado';
      var t = m + ' ' + sys, dev = (t.match(/;\s*(SM-[A-Z0-9]+|Lenovo[^;)]*|Redmi[^;)]*|moto[^;)]*)/i) || [])[1], and = (t.match(/Android\s+([\d.]+)/i) || [])[1];
      if (/iPhone/i.test(t)) return 'iPhone'; if (/iPad|Macintosh.*Mobile/i.test(t)) return 'iPad';
      return [dev ? dev.trim() : '', and ? 'Android ' + and.split('.')[0] : 'Android', /Chrome\//.test(t) && !dev ? 'Chrome' : ''].filter(Boolean).join(' · ');
    }
    function iniciais(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join(''); }
    function falta(fim) { var s2 = Math.max(0, Math.round((new Date(fim) - Date.now()) / 1000)); return Math.floor(s2 / 60) + ':' + ('0' + s2 % 60).slice(-2); }
    var nomesUso = {}, testesUso = {};
    function usoDe(x) {   // quem está usando o tablet agora (o tablet avisa a cada minuto)
      var e = x.estado || null; if (!x.ativo || !e || !e.fase) return {};
      var idade = Date.now() - new Date(x.estado_em || 0), nome = nomesUso[e.participacao_id] || '', teste = testesUso[e.teste_id] || 'teste';
      if (e.fase === 'livre') return idade > 15 * 60000 ? {} : { chip: 'Livre', cor: '#3FA66B' };
      if (idade > 3 * 60000) return { tipo: 'sinal', chip: 'Sem sinal', cor: '#8a8486', nome: nome, linha: (e.fase === 'teste' ? teste + ' · ' : '') + 'último sinal às ' + new Date(x.estado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) };
      if (e.fase === 'teste') return { tipo: 'uso', chip: 'Em uso', cor: '#ee7330', nome: nome || 'Jovem', linha: teste + (e.inicio ? ' · começou ' + new Date(e.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''), fim: e.fim_previsto };
      return { tipo: 'uso', chip: 'Em uso', cor: '#ee7330', nome: nome || 'Jovem', linha: 'escolhendo o teste' + (e.total ? ' · ' + (e.feitos || 0) + ' de ' + e.total + ' feitos' : '') };
    }
    async function carregarUso() {
      var ps = [], ts = [];
      lista.forEach(function (x) { var e = x.estado; if (e && e.participacao_id && !nomesUso[e.participacao_id]) ps.push(e.participacao_id); if (e && e.teste_id && !testesUso[e.teste_id]) ts.push(e.teste_id); });
      try { if (ps.length) (await q(sb.from('participacoes').select('id, jovens(nome)').in('id', ps))).forEach(function (r) { nomesUso[r.id] = (r.jovens || {}).nome || ''; }); } catch (e) {}
      try { if (ts.length) (await q(sb.from('testes').select('id, nome').in('id', ts))).forEach(function (r) { testesUso[r.id] = r.nome; }); } catch (e) {}
    }
    function grupo(x) { var s = situacao(x)[0]; return s === 'Pronto' ? 'prontos' : s === 'Desativado' ? 'desativados' : s === 'Sem conexão' ? 'desatualizados' : s === 'Aguardando ligar' ? 'aguardando' : 'pendentes'; }
    function quando(d) { if (!d) return '—'; var t = new Date(d), h = new Date(); var ontem = new Date(h); ontem.setDate(h.getDate() - 1);
      var hm = t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return t.toDateString() === h.toDateString() ? 'hoje ' + hm : t.toDateString() === ontem.toDateString() ? 'ontem ' + hm : t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hm; }
    function desenhar() {
      var box = area.querySelector('#tb-lista');
      var cont = { todos: lista.length, prontos: 0, aguardando: 0, pendentes: 0, desatualizados: 0, desativados: 0 }; lista.forEach(function (x) { cont[grupo(x)]++; }); cont.app = lista.filter(appAntigo).length;
      contaAba('lista', lista.length);
      var kp = area.querySelector('#tb-kp'), nPed = +(kp.getAttribute('data-ped') || 0);
      kp.innerHTML = [['prontos', 'prontos', '#3FA66B'], ['aguardando', 'aguardando ligar', '#e0a100'], ['pendentes', 'com envio pendente', '#ee7330'], ['desatualizados', 'sem conexão (7 dias)', '#D9534F'], ['app', 'app desatualizado', '#8b6fd6'], ['desativados', 'desativados', '#8a8486']].map(function (k) {
        return '<button type="button" class="tb-k" data-kf="' + k[0] + '" style="--c:' + k[2] + '"><b>' + cont[k[0]] + '</b><span>' + k[1] + '</span></button>'; }).join('') +
        '';
      kp.querySelectorAll('[data-kf]').forEach(function (b) { b.addEventListener('click', function () { filtroTb = b.getAttribute('data-kf'); try { localStorage.setItem('cf_tb_filtro', filtroTb); } catch (e) {} irAba('lista'); desenhar(); }); });
      if (!lista.length) { box.innerHTML = '<section class="card bloco"><p class="dica vz">Nenhum tablet cadastrado ainda. Use "Ler QR do tablet" (o tablet mostra o QR ao abrir o app) ou "Cadastrar com código".</p></section>'; return; }
      var bus = ui.normalizar(buscaTb || '');
      var vis = lista.filter(function (x) { return (filtroTb === 'todos' || (filtroTb === 'app' ? appAntigo(x) : grupo(x) === filtroTb)) && (!bus || ui.normalizar([x.nome, x.etiqueta, x.imei, x.numero_serie, x.email_conta, x.modelo].join(' ')).indexOf(bus) >= 0); });
      var NF = [['todos', 'Todos'], ['prontos', 'Prontos'], ['aguardando', 'Aguardando ligar'], ['pendentes', 'Envio pendente'], ['desatualizados', 'Sem conexão'], ['app', 'App desatualizado'], ['desativados', 'Desativados']];
      box.innerHTML = '<div class="pt-filtros tb-fl"><input class="entrada" type="search" id="tb-busca" placeholder="Buscar por nome, IMEI, série ou e-mail" value="' + esc(buscaTb || '') + '">' +
        NF.map(function (f) { return '<button type="button" class="pt-chip' + (filtroTb === f[0] ? ' on' : '') + '" data-tbf="' + f[0] + '">' + f[1] + ' <span class="pt-n">' + cont[f[0]] + '</span></button>'; }).join('') + '</div>' +
        (vis.length ? '<div class="tb-gr2">' + vis.map(function (x) {
          var s = situacao(x), num = String(x.etiqueta || x.nome.replace(/\D/g, '') || '?').replace(/[^0-9A-Za-z]/g, '').slice(0, 3) || '?';
          var u = usoDe(x), cor = u.cor || s[2], chip = u.chip || (s[0] === 'Envio pendente' && x.pendentes ? x.pendentes + ' a enviar' : s[0] === 'Pronto' ? 'Livre' : s[0]);
          var faixa = u.tipo === 'uso' ? '<div class="tb-uso"><span class="tb-av">' + esc(iniciais(u.nome)) + '</span><div><b>' + esc(u.nome) + '</b><small>' + esc(u.linha) + '</small></div>' + (u.fim ? '<em data-fim="' + esc(u.fim) + '">' + falta(u.fim) + '</em>' : '') + '</div>'
            : u.tipo === 'sinal' ? '<div class="tb-sinal">⚠ ' + (u.nome ? '<b>' + esc(u.nome) + '</b> · ' : '') + esc(u.linha) + '</div>'
            : (x.ativo && x.ligado_em && s[0] === 'Pronto') ? (x.estado ? '<div class="tb-livre">✓ Aguardando um crachá</div>' : '<div class="tb-sinal">Ainda sem informação de uso · abra o app (v1.11 ou mais nova) para atualizar</div>') : '';
          var velho = appAntigo(x), aguard = x.ativo && !x.ligado_em;
          var dica = aguard ? 'ler a etiqueta no tablet para ligar' : (!u.tipo && x.ativo && x.ligado_em && s[0] === 'Pronto' && x.estado ? 'aguardando um crachá' : '');
          if (faixa.indexOf('tb-livre') >= 0) faixa = '';
          return '<article class="tb-c3" style="--c:' + cor + '"><div class="tb3-cab"><img src="assets/img/gol_dark.png" alt=""><div class="tb3-t"><b>' + esc(modeloLegivel(x).replace(/^Samsung\s+/i, '')) + '</b><small>Patrimônio · Kolping Estadual SP</small></div><span class="tb3-selo"><small>TABLET</small><i>' + esc(num) + '</i></span></div>' +
            '<div class="tb3-st"><span class="tb3-pill">● ' + esc(chip) + '</span>' + (dica ? '<span class="tb3-dica">' + dica + '</span>' : '') + '</div>' + faixa +
            '<div class="tb3-cor"><ul>' + (x.imei ? li3('imei', 'IMEI', x.imei) : '') + (x.numero_serie ? li3('serie', 'Nº DE SÉRIE', x.numero_serie) : '') + (x.email_conta ? li3('email', 'CONTA DO APARELHO', x.email_conta, true) : '') +
              (!x.imei && !x.numero_serie && !x.email_conta ? '<li class="tb3-vazio">IMEI, série e conta não informados · use Editar</li>' : '') + '</ul><span class="tb3-qr" title="QR da etiqueta: abre o app neste tablet">' + qrMini(x.id) + '</span></div>' +
            '<div class="tb-bl tb3-bl"><div class="tb-t"><small>ÚLTIMA CONEXÃO</small><b>' + (x.ultima_conexao ? quando(x.ultima_conexao) : '—') + '</b></div><div class="tb-t' + (velho ? ' tb-velho' : '') + '"><small>APP</small><b>' + (x.versao_app ? (velho ? '↑ v' : 'v') + esc(x.versao_app) + (velho ? ' · atualizar' : '') : '—') + '</b></div></div>' +
            '<div class="tb-ft tb3-ft"><button type="button" data-ed="' + x.id + '">Editar</button><button type="button" data-cod="' + x.id + '">' + (aguard ? 'Ligar com código' : 'Novo código') + '</button><button type="button" class="tb-mais" data-mais="' + x.id + '" aria-label="Mais opções de ' + esc(x.nome) + '">⋯</button></div></article>';
        }).join('') + '</div>' : '<p class="dica vz">Nenhum tablet nesse filtro ou busca.</p>');
      box.querySelectorAll('[data-tbf]').forEach(function (b) { b.addEventListener('click', function () { filtroTb = b.getAttribute('data-tbf'); try { localStorage.setItem('cf_tb_filtro', filtroTb); } catch (e) {} desenhar(); }); });
      box.querySelectorAll('[data-cod]').forEach(function (b) { b.addEventListener('click', async function () { try { mostrarCodigo(await q(sb.rpc('tablet_novo_codigo', { p_tablet: b.getAttribute('data-cod') }))); carregar(); } catch (e) { erro(e); } }); });
      box.querySelectorAll('[data-ed]').forEach(function (b) { b.addEventListener('click', function () { form(lista.filter(function (y) { return y.id === b.getAttribute('data-ed'); })[0]); }); });
      box.querySelectorAll('[data-mais]').forEach(function (b) { b.addEventListener('click', function () { maisOpcoes(lista.filter(function (y) { return y.id === b.getAttribute('data-mais'); })[0]); }); });
      var ib = box.querySelector('#tb-busca'); ib.addEventListener('input', function () { buscaTb = ib.value; var pos = ib.selectionStart; desenhar(); var n = area.querySelector('#tb-busca'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} });
    }
    function maisOpcoes(x) {
      var j = ui.janela({ titulo: x.nome, largura: 420, confirmarDescarte: false,
        corpo: '<div class="tb-menu"><button type="button" class="btn" data-o="etq">' + ui.icone('impressora', 16) + 'Imprimir a etiqueta deste tablet</button><button type="button" class="btn" data-o="hist">🕘 Ver o histórico deste tablet</button>' +
          '<button type="button" class="btn ' + (x.ativo ? 'btn-perigo' : '') + '" data-o="at">' + (x.ativo ? '⛔ Desativar' : '✓ Reativar') + '</button></div>',
        botoes: [{ texto: 'Fechar', acao: 'fechar' }] });
      var el = j.elemento;
      el.querySelector('[data-o="etq"]').addEventListener('click', function () { j.fechar(true); imprimirEtiquetas([x]); });
      el.querySelector('[data-o="hist"]').addEventListener('click', function () { j.fechar(true); filtroHist = x.id; irAba('hist'); historico(); });
      el.querySelector('[data-o="at"]').addEventListener('click', async function () {
        if (x.ativo && !(await ui.confirmar('Desativar ' + x.nome + '?', 'A chave deste tablet para de funcionar na hora. Para usar de novo, gere um novo código ou libere pelo QR.', 'Desativar', 'Cancelar'))) return;
        j.fechar(true);
        try { await q(sb.rpc('tablet_ativar', { p_tablet: x.id, p_ativo: !x.ativo })); carregar(); } catch (e) { erro(e); }
      });
    }
    function form(x) {   // 4.31.16 · no padrão das etiquetas
      function nEtq(t) { return String(t.etiqueta || String(t.nome || '').replace(/\D/g, '') || '').replace(/^0+(?=\d)/, ''); }
      var usados = lista.filter(function (t) { return !x || t.id !== x.id; }).map(nEtq), prox = 1; while (usados.indexOf(String(prox)) >= 0) prox++;
      var etq0 = x ? String(x.etiqueta || '') : String(prox).padStart(2, '0'), nome0 = x ? x.nome : 'TABLET ' + etq0, nomeMexido = !!x && x.nome !== 'TABLET ' + String(x.etiqueta || '');
      function uniq(a) { return a.filter(function (v, k) { return v && a.indexOf(v) === k; }).sort(); }
      var modelos = uniq(lista.map(function (t) { return t.modelo; })), emails = uniq(lista.map(function (t) { return t.email_conta; }));
      var j = ui.janela({ titulo: x ? 'Editar tablet' : 'Cadastrar tablet', largura: 600,
        corpo: '<div class="cad-row"><label class="campo"><span>Etiqueta *</span><input class="entrada cad-etq" id="tb-e" inputmode="numeric" maxlength="4" value="' + esc(etq0) + '"></label>' +
          '<label class="campo"><span>Nome</span><input class="entrada" id="tb-n" value="' + esc(nome0) + '"><small class="cad-st" id="tb-st"></small></label></div>' +
          '<label class="campo"><span>Modelo</span><input class="entrada" id="tb-m" list="tb-ml" value="' + esc(x ? x.modelo || '' : (modelos[modelos.length - 1] || '')) + '" placeholder="ex.: Samsung Galaxy Tab A9+ SM-X210"><datalist id="tb-ml">' + modelos.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist><small class="dica">Os modelos já cadastrados aparecem na lista. Também dá para digitar outro.</small></label>' + camposId(x, emails),
        botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: x ? 'Salvar' : 'Cadastrar', principal: true, aoClicar: async function (f) {
          var n = f.querySelector('#tb-n').value.trim(), e = f.querySelector('#tb-e').value.replace(/[^0-9A-Za-z]/g, '').toUpperCase(), m = f.querySelector('#tb-m').value.trim();
          if (!e) { ui.toast('Digite o número da etiqueta.', 'erro'); return false; }
          if (usados.indexOf(e.replace(/^0+(?=\d)/, '')) >= 0) { ui.toast('Já existe um tablet com a etiqueta ' + e + '.', 'erro'); return false; }
          if (!n) n = 'TABLET ' + e;
          try {
            var d = lerId(f);
            if (x) { await q(sb.rpc('tablet_salvar', { p_tablet: x.id, p_nome: n, p_etiqueta: e, p_modelo: m })); await q(sb.rpc('tablet_dados_salvar', { p_tablet: x.id, p_imei: d.imei, p_serie: d.serie, p_email: d.email })); ui.toast('Tablet salvo.', 'ok'); }
            else { var rc = await q(sb.rpc('tablet_cadastrar', { p_nome: n, p_etiqueta: e, p_modelo: m })); if (rc && rc.tablet && (d.imei || d.serie || d.email)) { try { await q(sb.rpc('tablet_dados_salvar', { p_tablet: rc.tablet, p_imei: d.imei, p_serie: d.serie, p_email: d.email })); } catch (e2) {} } ui.toast(n + ' cadastrado. Para ligar, leia a etiqueta no tablet.', 'ok'); }
            carregar(); return true;
          } catch (er) { erro(er); return false; }
        } }] });
      var el = j.elemento, ie = el.querySelector('#tb-e'), inn = el.querySelector('#tb-n');
      el.querySelector('.janela').classList.add('lp-jan');
      el.querySelector('.janela-cab h2').innerHTML = '<img src="assets/img/gol_dark.png" alt=""><span><small>' + (x ? 'EDITAR TABLET' : 'CADASTRAR TABLET') + '</small>' + (x ? esc(x.nome) : 'Novo tablet') + '</span>';
      el.querySelector('.janela-x').insertAdjacentHTML('beforebegin', '<span class="lp-selo"><small>TABLET</small><i id="tb-selo"></i></span>');
      el.querySelector('.janela-pe').insertAdjacentHTML('afterbegin', '<span class="lp-salvo" style="color:var(--texto-3);font-weight:600">' + (x ? '' : 'Depois, é só ler a etiqueta no tablet para ligar.') + '</span>');
      function atual() {
        var e = ie.value.replace(/[^0-9A-Za-z]/g, '').toUpperCase(), k = e.replace(/^0+(?=\d)/, '');
        el.querySelector('#tb-selo').textContent = e || '··';
        if (!nomeMexido) inn.value = e ? 'TABLET ' + e : '';
        var st = el.querySelector('#tb-st');
        if (!e) { st.className = 'cad-st'; st.textContent = 'O próximo número livre é o ' + String(prox).padStart(2, '0') + '.'; }
        else if (usados.indexOf(k) >= 0) { st.className = 'cad-st al'; st.textContent = '⚠ Já existe um tablet com a etiqueta ' + e + '.'; }
        else { st.className = 'cad-st ok'; st.textContent = '✓ Número livre' + (x ? '' : ' · o próximo livre é o ' + String(prox).padStart(2, '0')); }
      }
      ie.addEventListener('input', atual); inn.addEventListener('input', function () { nomeMexido = true; });
      atual();
    }
    function camposId(x, emails) {
      return '<fieldset class="tb-fs cad-fs"><legend>Identificação do aparelho · opcional</legend><p class="dica" style="margin:0 0 8px">No tablet: Configurações › Sobre o tablet (IMEI e nº de série).</p>' +
        '<div class="cad-two"><label class="campo"><span>IMEI</span><input class="entrada" id="tb-imei" inputmode="numeric" value="' + esc(x ? x.imei || '' : '') + '" placeholder="15 números"></label>' +
        '<label class="campo"><span>Nº de série</span><input class="entrada" id="tb-serie" value="' + esc(x ? x.numero_serie || '' : '') + '" placeholder="ex.: R9XW…" style="text-transform:uppercase"></label></div>' +
        '<label class="campo"><span>Conta do aparelho (e-mail)</span><input class="entrada" id="tb-email" type="email" list="tb-el" value="' + esc(x ? x.email_conta || '' : '') + '" placeholder="ex.: tablets9@kolpingestadualsp.onmicrosoft.com"><datalist id="tb-el">' + (emails || []).map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist><small class="dica">A lista mostra as contas já usadas nos outros tablets.</small></label></fieldset>';
    }
    function lerId(f) { function v(id) { var e = f.querySelector(id); return e ? e.value.trim() : ''; } return { imei: v('#tb-imei'), serie: v('#tb-serie'), email: v('#tb-email') }; }
    /* ---------- Etiquetas (modelo A2 · 75 × 38 mm, folha A4) ---------- */
    function etiquetas() {
      if (!lista.length) { ui.toast('Nenhum tablet cadastrado.', 'erro'); return; }
      var j = ui.janela({ titulo: 'Imprimir etiquetas', largura: 560, confirmarDescarte: false,
        corpo: '<p class="dica" style="margin:0 0 8px">Etiqueta de 94 × 46 mm · folha A4 com 12 (2 colunas × 6 linhas) e linhas de corte. Papel adesivo A4 (pode ser papel foto). Na impressão, escolha <b>tamanho real (100%)</b>. O QR Code abre o app no tablet (instalar e ligar).</p>' +
          '<label style="font-weight:700"><input type="checkbox" id="et-todos" checked> Todos os tablets</label><div class="et-l">' +
          lista.map(function (x) { return '<label><input type="checkbox" class="et-c" value="' + x.id + '" checked> ' + esc(x.nome) + (x.etiqueta && String(x.nome).indexOf(x.etiqueta) < 0 ? ' · ' + esc(x.etiqueta) : '') + ' <small class="et-st">' + (!x.ativo ? 'desativado' : x.ligado_em ? 'ligado' : 'aguardando ligar') + '</small></label>'; }).join('') + '</div>',
        botoes: [{ texto: 'Cancelar', acao: 'fechar' }, { texto: 'Gerar etiquetas', principal: true, aoClicar: function (f) {
          var ids = [].map.call(f.querySelectorAll('.et-c:checked'), function (c) { return c.value; });
          if (!ids.length) { ui.toast('Escolha pelo menos um tablet.', 'erro'); return false; }
          imprimirEtiquetas(lista.filter(function (x) { return ids.indexOf(x.id) >= 0; })); return true; } }] });
      var el = j.elemento; el.querySelector('#et-todos').addEventListener('change', function (e) { el.querySelectorAll('.et-c').forEach(function (c) { c.checked = e.target.checked; }); });
    }
    function imprimirEtiquetas(ts) {
      var base = location.href.replace(/#.*$/, '').replace(/[^/]*$/, ''), urlBase = location.origin + location.pathname;
      function qr(t) { if (typeof window.qrcode !== 'function') return ''; var qq = window.qrcode(0, 'M'); qq.addData(t); qq.make(); return qq.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); }
      var ic = { imei: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>', serie: '<path d="M4 7h16M4 12h16M4 17h10"/>', email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>' };
      function lin(i, rot, v) { return v ? '<li><svg viewBox="0 0 24 24">' + ic[i] + '</svg><div><em>' + rot + '</em><b>' + esc(v) + '</b></div></li>' : ''; }
      var cards = ts.map(function (x) {
        var num = String(x.etiqueta || x.nome.replace(/\D/g, '') || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 4);
        return '<div class="y"><div class="cab"><img src="' + base + 'assets/img/gol_dark.png"><div><b>Projeto Gol Testes</b><small>Patrimônio · Kolping Estadual de São Paulo</small></div></div>' +
          '<div class="selo"><small>TABLET</small><i>' + esc(num) + '</i></div><div class="cor"><ul>' + lin('imei', 'IMEI', x.imei) + lin('serie', 'Nº DE SÉRIE', x.numero_serie) + lin('email', 'CONTA DO APARELHO', x.email_conta).replace('<b>', '<b class="mail">') +
          (!x.imei && !x.numero_serie && !x.email_conta ? '<li><div><em>TABLET</em><b>' + esc(x.nome) + '</b></div></li>' : '') + '</ul><div class="qr">' + qr(base + 'testes/?t=' + x.id) + '</div></div>' +
          '<div class="pe"><img src="' + base + 'assets/img/kolping_light.png"><span>NÃO RETIRAR</span></div></div>';
      }).join('');
      var css = '@font-face{font-family:P;src:url(' + base + 'assets/fonts/poppins-regular.woff2)}@font-face{font-family:P;font-weight:700 800;src:url(' + base + 'assets/fonts/poppins-bold.woff2)}@font-face{font-family:CC;src:url(' + base + 'assets/fonts/codigo-cracha.woff)}' +
        '@page{size:A4;margin:10.5mm 11mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:P,sans-serif}' +
        '.folha{display:grid;grid-template-columns:repeat(2,90.75mm);grid-auto-rows:45.98mm;gap:2.42mm 7.26mm;justify-content:center}' +
        '.y{width:90.75mm;height:45.98mm;border-radius:4.23mm;overflow:hidden;background:#fff;border:.2.42mm solid #ddd;display:grid;grid-template-rows:13.91mm 1fr 6.05mm;position:relative;break-inside:avoid}' +
        '.cab{background:linear-gradient(110deg,#1d1919,#2d2626 55%,#4a2c1b);display:flex;align-items:center;gap:2.66mm;padding:0 24.2mm 0 3.63mm;color:#f4f1ef}.cab img{width:9.07mm;height:9.07mm;border-radius:50%;box-shadow:0 0 0 .6.05mm rgba(238,115,48,.7)}.cab b{font-size:3.75mm;display:block}.cab small{font-size:2.3mm;color:#cfc7c7;display:block}' +
        '.selo{position:absolute;right:3.63mm;top:1.57mm;width:18.15mm;height:10.77mm;border-radius:3.39mm;background:linear-gradient(135deg,#f08a4b,#e0631f);box-shadow:0 .4.84mm 1.45mm rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1b1111}.selo small{font-size:1.69mm;font-weight:800;letter-spacing:.2em;margin-bottom:.2.42mm}.selo i{font:700 6.78mm/1 CC,monospace;font-style:normal}' +
        '.cor{display:flex;gap:3.02mm;align-items:center;padding:1.69mm 3.63mm .9.68mm 4.23mm;min-height:0;overflow:hidden}ul{list-style:none;margin:0;padding:0;flex:1;min-width:0}li{display:flex;gap:1.81mm;margin-bottom:1.45mm}li svg{width:2.78mm;height:2.78mm;stroke:#ee7330;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none;margin-top:.3.63mm}li em{display:block;font-style:normal;font-size:2.06mm;font-weight:800;letter-spacing:.1em;color:#8a8486}li b{display:block;color:#272323;font-size:2.78mm;white-space:nowrap}' +
        '.qr{background:#fff;border-radius:3.02mm;padding:1.21mm;box-shadow:0 0 0 .4.84mm #f1e6df;margin-bottom:.6.05mm}.qr svg{width:17.54mm;height:17.54mm;display:block}' +
        '.pe{background:#f7f3f1;display:flex;align-items:center;justify-content:space-between;padding:0 3.63mm;border-top:.2.42mm solid #efe9e7}.pe img{height:3.15mm}.pe span{font-size:2.06mm;color:#8a8486;letter-spacing:.06em}' +
        '.folha{grid-template-columns:repeat(2,94mm)!important;grid-auto-rows:46mm!important;gap:0!important}.y{width:94mm!important;height:46mm!important;border-radius:0!important;border:0!important;outline:.15mm dashed #bbb;outline-offset:-.08mm}.cab{padding-left:4mm!important}.cor{padding-left:5.5mm!important;padding-right:4mm!important}.pe{padding:0 4mm 0 5.5mm!important}li b.mail{white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;font-size:2.35mm!important;font-weight:700;letter-spacing:-.02em}';
      var w = window.open('', '_blank');
      if (!w) { ui.toast('O navegador bloqueou a nova janela. Permita pop-ups para este site.', 'erro'); return; }
      w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas dos tablets</title><style>' + css + '</style></head><body><div class="folha">' + cards + '</div><script>window.onload=function(){setTimeout(function(){window.print();},600);};<\/script></body></html>');
      w.document.close();
    }
    function mostrarCodigo(r) {
      var c = String(r.codigo || '');
      ui.janela({ titulo: 'Código para ligar o tablet', largura: 460, confirmarDescarte: false,
        corpo: '<p>No tablet, abra o <b>Projeto Gol Testes</b> e digite este código. Ele vale por <b>10 minutos</b> e só uma vez.</p><div class="tb-pin">' + esc(c.slice(0, 2) + ' ' + c.slice(2, 4) + ' ' + c.slice(4)) + '</div>' });
    }
    area.querySelector('#tb-novo').addEventListener('click', function () { form(null); });
    carregar();
  }

  window.CF.testesTablet = { editor: editor, tablets: tablets };
})();
