const ROUTE_TITLES: Array<[RegExp, string]> = [
  [/^\/admin\/accounts\/[^/]+$/, "Detalhe da conta · Trama Editorial"],
  [/^\/admin\/accounts$/, "Contas da plataforma · Trama Editorial"],
  [/^\/admin\/health$/, "Saúde da plataforma · Trama Editorial"],
  [/^\/admin\/team$/, "Equipe da plataforma · Trama Editorial"],
  [/^\/admin\/schedule$/, "Agenda da plataforma · Trama Editorial"],
  [/^\/admin$/, "Painel · Trama Editorial"],
  [/^\/[^/]+\/admin\/team$/, "Equipe da conta · Trama Editorial"],
  [/^\/[^/]+\/admin\/license$/, "Licença · Trama Editorial"],
  [/^\/[^/]+\/admin\/audit$/, "Auditoria · Trama Editorial"],
  [/^\/[^/]+\/admin\/closure$/, "Encerramento · Trama Editorial"],
  [/^\/[^/]+\/admin$/, "Painel da conta · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/content$/, "Conteúdo · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/schedule$/, "Agenda · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/editor$/, "Editor · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/navigation$/, "Navegação · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/themes$/, "Temas · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/settings$/, "Configurações · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/paths$/, "Trilhas · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/templates$/, "Templates · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/audience\/report$/, "Relatório da audiência · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/audience$/, "Audiência · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/analytics$/, "Analytics · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/access$/, "Acesso · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/history$/, "Histórico · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/health$/, "Saúde · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/export$/, "Importação e exportação · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/team$/, "Equipe · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/authors$/, "Autores · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/integrations$/, "Integrações · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin\/tags$/, "Tags · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/admin$/, "Visão geral · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/preferences$/, "Preferências · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/library$/, "Biblioteca · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/account$/, "Minha conta · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/pro$/, "Assinatura Pro · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/archive$/, "Arquivo · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/search$/, "Busca · Trama Editorial"],
  [/^\/[^/]+\/[^/]+\/paths$/, "Trilhas · Trama Editorial"],
];

export function resolveRouteTitle(pathname: string): string | null {
  for (const [pattern, title] of ROUTE_TITLES) {
    if (pattern.test(pathname)) return title;
  }
  return null;
}
