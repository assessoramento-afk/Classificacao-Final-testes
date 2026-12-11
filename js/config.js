/* =====================================================================
   Classificação Final · Projeto Gol Jovens Talentos
   Configuração geral. A chave abaixo é a chave PÚBLICA (publishable):
   ela pode ficar no navegador porque o banco protege os dados com RLS.
   Nunca coloque aqui a chave secreta (secret / service_role).
   ===================================================================== */
window.CF_CONFIG = Object.freeze({
  versao: '4.31.16',
  // versão atual do app dos tablets (Projeto Gol Testes): tablets com versão menor aparecem como "app desatualizado"
  versaoAppTablet: '1.15.3',
  agendaAtiva: false,   // Agenda desativada temporariamente (menu, tela e sincronização com o Google). Para reativar: true.
  supabaseUrl: 'https://nctyfeoifbuloihidabg.supabase.co',
  supabaseKey: 'sb_publishable_PPZ9u2KDQa9UjnWjVBa8fA_oexm1iHh',
  nomeSistema: 'Classificação Final',
  programa: 'Projeto Gol Jovens Talentos',
  senhaMinima: 8,
  // Entrar com contas da Kolping (o provedor precisa estar ligado no Supabase · Authentication)
  loginGoogle: true,       // @kolpingsp.org
});
