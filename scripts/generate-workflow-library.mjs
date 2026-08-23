import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = "/home/ubuntu/workflow-library-tutoriais-de-ia";

const categories = [
  {
    id: "marketing-e-conteudo",
    name: "Marketing e Conteúdo",
    audience: "marketing, conteúdo, growth, marca e comunicação",
    rationale: "Concentra tarefas de alta recorrência, grande volume de texto e variações criativas que exigem revisão de marca e de fatos.",
    inputs: "briefing, público, dados de campanha, exemplos aprovados, diretrizes de marca e fontes verificáveis",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Perplexity, busca do Google ou biblioteca de pesquisas", "Notion, Google Docs, Figma ou Canva", "Zapier, Make ou n8n"],
    process: ["Defina objetivo de negócio, público, mensagem principal, canal e restrições de marca.", "Reúna as fontes, exemplos aprovados, dados de desempenho e objeções do público antes de pedir qualquer texto.", "Estruture uma primeira versão com hipóteses explícitas, ângulos alternativos e uma hierarquia clara de mensagens.", "Revise fatos, tom, promessas, direitos de uso, acessibilidade e aderência à marca com uma pessoa responsável.", "Transforme a versão aprovada nos formatos necessários e registre o que foi decidido para reutilização futura.", "Publique ou entregue o artefato e acompanhe os indicadores definidos no briefing para aprender no próximo ciclo."],
    review: "Nunca publique texto, imagem ou afirmação factual sem revisão humana de marca, produto e fontes.",
    entries: [
      ["Transformar entrevistas de clientes em ICP acionável", "substitui a síntese manual de entrevistas dispersas", "matriz de ICP, dores, gatilhos e mensagens"],
      ["Criar diagnóstico de posicionamento a partir de concorrentes", "substitui a primeira rodada de leitura e comparação competitiva", "mapa de categorias, diferenciais e riscos de mensagem"],
      ["Montar calendário editorial de 30 dias", "substitui a pauta mensal criada do zero", "calendário com temas, formatos, responsáveis e CTA"],
      ["Converter uma pesquisa em conteúdo pilar", "substitui o trabalho inicial de transformar evidência em narrativa", "artigo pilar, outline e fontes citadas"],
      ["Recortar um webinar em campanha multicanal", "substitui o retrabalho de adaptar uma gravação para vários canais", "pacote de posts, e-mails, cortes e CTA"],
      ["Planejar campanha de lançamento de produto", "substitui o rascunho fragmentado de plano de lançamento", "plano de campanha, mensagens e cronograma"],
      ["Construir cluster SEO por intenção de busca", "substitui a organização manual de temas e páginas", "mapa de cluster, páginas prioritárias e briefs"],
      ["Escrever briefing criativo para campanha", "substitui a consolidação manual de contexto para criação", "briefing com problema, público, mensagem e critérios"],
      ["Sintetizar social listening em oportunidades", "substitui a leitura dispersa de comentários e menções", "relatório de temas, linguagem e oportunidades"],
      ["Redigir landing page orientada a conversão", "substitui o primeiro rascunho de página de campanha", "copy modular de página, prova e CTA"],
      ["Criar sequência de nutrição por estágio", "substitui a redação isolada de e-mails de lifecycle", "sequência de e-mails, gatilhos e métricas"],
      ["Planejar reativação de base inativa", "substitui a montagem manual de hipóteses e mensagens", "segmentos, campanha de reativação e regras"],
      ["Gerar variações de anúncio com governança", "substitui a produção repetitiva de versões de mídia paga", "matriz de criativos, copys e hipóteses"],
      ["Transformar projeto em estudo de caso", "substitui a estruturação manual de uma narrativa de resultado", "case com contexto, processo, evidência e aprovação"],
      ["Criar narrativa para comparação competitiva", "substitui o primeiro rascunho de battlecard de mercado", "mensagens, perguntas e limites de comparação"],
      ["Produzir relatório mensal de marketing", "substitui a consolidação inicial de dados e aprendizados", "narrativa executiva, indicadores e próximos testes"],
      ["Desenhar teste de mensagem por segmento", "substitui a formulação solta de hipóteses de posicionamento", "plano de teste, segmentos, versões e decisão"],
      ["Roteirizar vídeos curtos de campanha", "substitui a ideação manual de roteiros em série", "roteiros, ganchos, CTA e orientações de edição"],
      ["Criar briefing para creator ou influenciador", "substitui a adaptação manual de marca para parceiros", "briefing, entregáveis, mensagens e aprovações"],
      ["Preparar FAQ de comunicação para lançamento", "substitui a coleta dispersa de perguntas e respostas", "FAQ validado, responsáveis e plano de atualização"],
    ],
  },
  {
    id: "vendas-e-revops",
    name: "Vendas e RevOps",
    audience: "vendas, pré-vendas, parcerias, revenue operations e liderança comercial",
    rationale: "Acelera preparação, documentação e coordenação comercial sem substituir julgamento de conta, negociação ou aprovação de proposta.",
    inputs: "CRM, notas de reunião, histórico da conta, pesquisa pública, catálogo de produto, política comercial e exemplos aprovados",
    toolOptions: ["ChatGPT, Claude ou Gemini", "HubSpot, Salesforce, Pipedrive ou planilha", "LinkedIn, Perplexity ou pesquisa pública", "Notion, Google Docs ou Slack"],
    process: ["Delimite conta, estágio, objetivo comercial, hipótese e próxima decisão desejada.", "Consolide CRM, conversas, histórico de produto, dados públicos e regras comerciais em um único briefing.", "Gere uma primeira estrutura com fatos separados de hipóteses e campos que precisam de confirmação humana.", "Revise preço, escopo, termos, riscos de compromisso e dados pessoais antes de enviar qualquer material.", "Registre o resultado no CRM ou espaço de trabalho, com responsável, prazo e próximo passo objetivo.", "Use o resultado da interação para atualizar objeções, playbooks e critérios de qualificação."],
    review: "Não invente dados de conta, condições comerciais, casos de clientes ou compromissos de produto.",
    entries: [
      ["Preparar briefing de conta antes da discovery", "substitui a pesquisa dispersa antes de uma reunião", "briefing de conta, hipóteses e perguntas"],
      ["Transformar call de discovery em plano de ação", "substitui a ata comercial feita manualmente", "resumo, dores, critérios e próximos passos"],
      ["Construir plano de conta estratégico", "substitui a organização inicial de stakeholders e oportunidades", "account plan com mapa de influência e riscos"],
      ["Criar proposta comercial a partir de escopo", "substitui o primeiro rascunho de proposta", "proposta modular, premissas e itens em aberto"],
      ["Montar sequência outbound baseada em hipótese", "substitui a redação isolada de prospecção", "cadência multicanal por persona"],
      ["Criar scorecard de qualificação de oportunidade", "substitui a avaliação inconsistente de deals", "scorecard, evidências e recomendação"],
      ["Organizar banco de objeções e respostas", "substitui a memória individual de objeções recorrentes", "playbook de objeções com prova necessária"],
      ["Revisar risco de negócio em pipeline", "substitui a leitura manual de sinais de alerta", "lista priorizada de riscos e ações"],
      ["Limpar e enriquecer notas de CRM", "substitui a normalização manual após reuniões", "registro padronizado com campos essenciais"],
      ["Preparar estratégia de renovação", "substitui a consolidação tardia de valor e risco", "plano de renovação, valor entregue e agenda"],
      ["Responder RFP com matriz de evidências", "substitui a busca dispersa por respostas anteriores", "matriz de requisitos, fontes e respostas"],
      ["Criar battlecard de concorrente", "substitui a síntese manual de comparação de mercado", "battlecard com perguntas e limites de uso"],
      ["Escrever follow-up pós-reunião comercial", "substitui e-mails de acompanhamento feitos do zero", "e-mail com contexto, decisão e próxima ação"],
      ["Planejar território e cobertura comercial", "substitui a primeira divisão de foco por potencial", "plano de território, segmentos e cadência"],
      ["Preparar narrativa de forecast", "substitui a explicação manual de variações do pipeline", "narrativa de forecast, premissas e riscos"],
      ["Analisar ganhos e perdas de oportunidades", "substitui a categorização manual de motivos", "relatório de win-loss e ações de playbook"],
      ["Criar roteiro de discovery por persona", "substitui listas genéricas de perguntas", "roteiro por dor, impacto, processo e decisão"],
      ["Montar briefing executivo para patrocinador", "substitui a preparação manual de atualização de conta", "one-pager executivo com decisão solicitada"],
      ["Planejar co-sell com parceiro", "substitui o alinhamento informal entre empresas", "plano conjunto, responsabilidades e mensagens"],
      ["Converter diagnóstico em plano de expansão", "substitui a estruturação inicial de oportunidade de upsell", "hipótese de expansão, valor e etapas"],
    ],
  },
  {
    id: "produto-e-pesquisa",
    name: "Produto e Pesquisa",
    audience: "produto, UX research, design, inovação e produto digital",
    rationale: "Organiza descoberta, síntese de evidências e alinhamento de decisões em ambientes de alta ambiguidade.",
    inputs: "entrevistas, pesquisas, dados de uso, tickets, roadmap, métricas, protótipos e documentos de produto",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Dovetail, Notion ou planilha", "Figma, FigJam ou Miro", "Amplitude, Mixpanel, GA4 ou Looker"],
    process: ["Formule a decisão de produto que o workflow precisa apoiar e delimite o que ainda é desconhecido.", "Agrupe evidências brutas por fonte, período, segmento e confiabilidade antes de sintetizar.", "Peça à IA para separar observações, interpretações, hipóteses e perguntas em aberto.", "Revise padrões com produto, design e pesquisa; não trate síntese automática como evidência definitiva.", "Transforme o aprendizado em artefato de decisão com responsável, critério e próximo experimento.", "Registre a decisão e conecte-a à métrica ou ao comportamento que será acompanhado."],
    review: "Não use dados pessoais de usuários sem base autorizada; revise inferências e riscos de viés antes de decidir.",
    entries: [
      ["Sintetizar entrevistas de descoberta", "substitui a leitura manual de entrevistas isoladas", "temas, citações, necessidades e hipóteses"],
      ["Transformar problema em framing de produto", "substitui o primeiro rascunho de definição de problema", "problem statement, contexto e critérios de sucesso"],
      ["Criar PRD com critérios de aceitação", "substitui a estruturação inicial de requisitos", "PRD, não objetivos, riscos e critérios"],
      ["Refinar backlog a partir de objetivo", "substitui a triagem manual de itens dispersos", "backlog priorizado com racional e dependências"],
      ["Mapear jobs to be done de um segmento", "substitui a categorização inicial de necessidades", "mapa JTBD, contexto e resultados desejados"],
      ["Desenhar plano de teste de usabilidade", "substitui a montagem manual de roteiro e tarefas", "plano, roteiro, recrutamento e síntese"],
      ["Transformar notas de teste em insights", "substitui a síntese repetitiva de sessões", "padrões, severidade e recomendações"],
      ["Comparar funcionalidades de concorrentes", "substitui a coleta desorganizada de benchmarks", "matriz comparativa e perguntas estratégicas"],
      ["Criar narrativa de estratégia de produto", "substitui o alinhamento inicial de visão e escolhas", "narrativa, apostas, métricas e trade-offs"],
      ["Preparar atualização de roadmap", "substitui a explicação manual de mudanças para stakeholders", "comunicado com decisões, impacto e próximos marcos"],
      ["Escrever notas de lançamento centradas no usuário", "substitui a tradução de mudança técnica para benefício", "release notes por público e ação"],
      ["Alinhar stakeholders antes de decisão", "substitui a consolidação manual de pontos de vista", "memo de decisão, opções e recomendação"],
      ["Analisar pesquisa quantitativa de produto", "substitui a leitura inicial de respostas abertas e fechadas", "síntese de segmentos, tendências e limites"],
      ["Investigar adoção de funcionalidade", "substitui a primeira análise de sinais de uso", "diagnóstico de adoção, hipóteses e ações"],
      ["Converter insight em histórias de usuário", "substitui a transformação manual de necessidade em backlog", "histórias, critérios e perguntas em aberto"],
      ["Mapear jornada com fricções e oportunidades", "substitui a organização inicial de jornada", "journey map narrativo e oportunidades"],
      ["Desenhar experimento de produto", "substitui a formulação incompleta de hipótese e métrica", "plano de experimento, guardrails e decisão"],
      ["Sintetizar feedback de churn", "substitui a categorização manual de motivos de saída", "temas, evidências e hipóteses de retenção"],
      ["Conduzir post-mortem de incidente", "substitui a primeira organização de linha do tempo e ações", "post-mortem sem culpabilização e plano preventivo"],
      ["Preparar crítica de design baseada em objetivo", "substitui a coleta solta de feedback de interface", "roteiro de crítica, critérios e decisões"],
    ],
  },
  {
    id: "atendimento-e-sucesso-do-cliente",
    name: "Atendimento e Sucesso do Cliente",
    audience: "suporte, customer success, implantação, onboarding e experiência do cliente",
    rationale: "Foca tarefas de contexto, resposta, prevenção e expansão que têm alto volume e precisam de consistência sem perder empatia.",
    inputs: "tickets, conversas, base de conhecimento, histórico da conta, SLA, política de produto e métricas de saúde",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Zendesk, Intercom, Freshdesk ou Help Scout", "Notion, Confluence ou base de conhecimento", "HubSpot, Gainsight ou CRM"],
    process: ["Classifique o caso por impacto, urgência, conta, canal e política aplicável antes de redigir.", "Reúna histórico, fatos confirmados, artigo de suporte e contexto do cliente em um resumo único.", "Gere uma resposta ou plano que diferencie claramente orientação, hipótese e ação pendente.", "Revise tom, segurança, dados sensíveis, prazo prometido e necessidade de escalonamento humano.", "Registre o caso no sistema de atendimento com tags, causa provável e ação de prevenção.", "Use a recorrência dos casos para atualizar onboarding, produto ou base de conhecimento."],
    review: "Nunca exponha dados de outra conta, prometa prazo não aprovado ou trate orientação automática como decisão de suporte crítico.",
    entries: [
      ["Resumir ticket complexo para escalonamento", "substitui a reconstrução manual de contexto entre áreas", "resumo de caso, impacto, tentativas e pedido"],
      ["Criar resposta empática para incidente", "substitui a redação emergencial de comunicação ao cliente", "resposta com reconhecimento, status e próximo update"],
      ["Transformar tickets recorrentes em artigo", "substitui a consolidação manual de dúvidas repetidas", "artigo de base, passos e critérios de atualização"],
      ["Montar plano de onboarding por perfil", "substitui a adaptação manual de implantação", "plano de 30 dias, marcos e responsáveis"],
      ["Preparar QBR orientado a valor", "substitui a coleta dispersa de resultados da conta", "agenda, narrativa de valor, riscos e próximos passos"],
      ["Criar plano de recuperação de conta", "substitui a primeira estrutura de ação para cliente em risco", "plano de recuperação, sinais e cadência"],
      ["Sintetizar feedback de NPS", "substitui a categorização manual de comentários", "temas, detratores, promotores e ações"],
      ["Desenhar playbook de health score", "substitui a definição informal de sinais de saúde", "sinais, pesos, ação e revisão"],
      ["Criar roteiro de kickoff de cliente", "substitui a preparação repetitiva de reuniões iniciais", "agenda, perguntas, saídas e follow-up"],
      ["Transformar conversa em plano de sucesso", "substitui a documentação manual pós-reunião", "objetivos, marcos, métricas e donos"],
      ["Preparar comunicação de mudança de produto", "substitui o aviso genérico de alteração para clientes", "comunicado por impacto, FAQ e canal de suporte"],
      ["Revisar qualidade de respostas de suporte", "substitui a amostragem manual sem critério", "rubrica de qualidade, padrões e coaching"],
      ["Criar macro de suporte com contexto", "substitui respostas repetidas e inconsistentes", "macro, variáveis e condições de uso"],
      ["Identificar oportunidades de expansão", "substitui a leitura manual de uso e necessidades", "hipóteses de expansão e validações"],
      ["Mapear jornada de suporte do cliente", "substitui a organização inicial de pontos de fricção", "jornada, falhas e oportunidades de automação"],
      ["Preparar handoff de suporte para produto", "substitui o repasse informal de problemas recorrentes", "briefing de problema, evidências e impacto"],
      ["Criar plano de adoção de funcionalidade", "substitui a cadência improvisada de engajamento", "segmentos, mensagens, materiais e métrica"],
      ["Sintetizar reunião de account review", "substitui a ata manual de revisão de conta", "decisões, riscos, compromissos e próximos passos"],
      ["Desenhar pesquisa pós-atendimento", "substitui a criação solta de questionário de experiência", "pesquisa, momento de envio e plano de leitura"],
      ["Criar roteiro de desativação respeitosa", "substitui a comunicação improvisada de encerramento", "mensagem, retenção ética, dados e transição"],
    ],
  },
  {
    id: "operacoes-e-projetos",
    name: "Operações e Projetos",
    audience: "operações, PMO, implantação, administração, logística e gestão de projetos",
    rationale: "Captura atividades transversais de coordenação, documentação, melhoria contínua e acompanhamento que tornam a IA útil para quase todo tipo de empresa.",
    inputs: "processos atuais, atas, SOPs, planilhas, cronogramas, SLAs, indicadores e regras internas",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Notion, Confluence, Google Docs ou Microsoft 365", "Asana, Jira, Monday, ClickUp ou Trello", "Zapier, Make ou n8n"],
    process: ["Defina o processo, evento de início, resultado final, pessoas envolvidas e limite de autonomia da IA.", "Colete exemplos reais, exceções, documentos e dados operacionais antes de desenhar a rotina.", "Estruture etapas, pontos de decisão, responsáveis, entradas, saídas e indicadores do processo.", "Revise com quem executa o trabalho; valide exceções, compliance e viabilidade antes de automatizar.", "Implemente em pequena escala com checklists, campos obrigatórios e mecanismo de escalonamento.", "Meça tempo, qualidade, erro e adoção para revisar o processo e não apenas o prompt."],
    review: "Automação não substitui aprovação para exceções, mudanças irreversíveis, pagamentos, segurança ou decisões de pessoas.",
    entries: [
      ["Converter processo informal em SOP", "substitui a documentação inicial de uma rotina de equipe", "SOP com etapas, donos, exceções e checklist"],
      ["Transformar reunião em plano de projeto", "substitui a passagem manual de conversa para execução", "plano com marcos, riscos, donos e datas"],
      ["Criar relatório semanal de operações", "substitui a coleta manual de status dispersos", "update executivo, bloqueios e decisões"],
      ["Planejar kickoff de projeto interáreas", "substitui a preparação fragmentada de alinhamento", "agenda, RACI, riscos e plano de comunicação"],
      ["Mapear gargalos de processo", "substitui a primeira leitura de atrasos e retrabalho", "mapa de gargalos, hipótese e ação de teste"],
      ["Criar checklist de qualidade operacional", "substitui a memória individual de conferências críticas", "checklist, evidência e regra de escalonamento"],
      ["Preparar retrospectiva de projeto", "substitui a organização manual de lições aprendidas", "retrospectiva, causas, ações e responsáveis"],
      ["Montar cronograma a partir de escopo", "substitui a primeira estrutura de etapas e dependências", "cronograma com marcos, dependências e riscos"],
      ["Criar RACI de processo", "substitui o alinhamento informal de responsabilidades", "matriz RACI e critérios de atualização"],
      ["Sintetizar incidentes operacionais", "substitui a reconstrução manual de problemas recorrentes", "registro de incidente, causa provável e prevenção"],
      ["Planejar comunicação de mudança interna", "substitui o comunicado genérico de novo processo", "plano de comunicação, públicos e FAQ"],
      ["Desenhar fluxo de aprovação", "substitui a construção dispersa de regras e alçadas", "fluxo, alçadas, evidência e exceções"],
      ["Criar playbook de fornecedor", "substitui a organização manual de onboarding de parceiros", "playbook, contatos, SLAs e critérios"],
      ["Preparar handoff entre equipes", "substitui passagens de bastão dependentes de memória", "checklist de handoff, contexto e aceite"],
      ["Transformar dados em relatório de SLA", "substitui a redação manual de desempenho operacional", "narrativa de SLA, causas e plano"],
      ["Criar plano de contingência", "substitui a primeira estrutura de resposta a interrupções", "cenários, gatilhos, ações e comunicação"],
      ["Organizar backlog de melhoria contínua", "substitui a lista desconexa de oportunidades", "backlog priorizado, impacto e experimento"],
      ["Planejar auditoria interna de processo", "substitui a preparação manual de evidências", "plano, amostra, critérios e registro"],
      ["Criar briefing para automação no-code", "substitui o pedido vago para automação", "especificação de gatilho, dados, regras e erro"],
      ["Preparar transição de operação", "substitui a transferência improvisada de responsabilidade", "plano de transição, conhecimento e aceite"],
    ],
  },
  {
    id: "financas-e-planejamento",
    name: "Finanças e Planejamento",
    audience: "finanças, controladoria, FP&A, contabilidade gerencial, tesouraria e liderança financeira",
    rationale: "Prioriza interpretação, documentação e comunicação de dados financeiros, sempre mantendo revisão humana e trilha de evidências.",
    inputs: "balancetes, orçamento, forecast, planilhas, políticas financeiras, contratos, premissas e períodos comparáveis",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Excel, Google Sheets ou Power BI", "ERP, sistema de despesas ou BI financeiro", "Notion, Google Docs ou Microsoft 365"],
    process: ["Delimite período, entidade, moeda, premissas e fonte de cada número antes de qualquer análise.", "Consolide dados em uma base conferida e identifique lacunas, versões e ajustes manuais.", "Peça uma narrativa que separe cálculo, fato, hipótese, explicação provável e decisão necessária.", "Reconcilie números com fonte oficial e revise sensibilidade, materialidade, política e confidencialidade.", "Transforme a análise em artefato de decisão com cenários, responsáveis e prazo de atualização.", "Arquive fontes e premissas para rastreabilidade, auditoria e reuso no próximo ciclo."],
    review: "Não use IA como fonte de cálculo final, aconselhamento de investimento, parecer contábil ou aprovação de pagamento.",
    entries: [
      ["Explicar variação de orçamento versus realizado", "substitui a primeira narrativa manual de desvios", "ponte de variação, causas e ações"],
      ["Preparar narrativa de fechamento mensal", "substitui a redação inicial de reporte financeiro", "memo de fechamento, destaques e riscos"],
      ["Construir cenários de forecast", "substitui a organização inicial de premissas alternativas", "cenários, drivers, sensibilidade e decisão"],
      ["Criar pacote de reunião de orçamento", "substitui a montagem fragmentada de materiais", "agenda, números, opções e decisões pedidas"],
      ["Analisar despesas por centro de custo", "substitui a leitura manual de gastos dispersos", "diagnóstico, anomalias e perguntas de revisão"],
      ["Preparar business case de investimento", "substitui o primeiro rascunho de justificativa econômica", "business case, premissas, riscos e métricas"],
      ["Resumir contrato com impacto financeiro", "substitui a leitura inicial de cláusulas e valores", "resumo, obrigações, datas e pontos para validação"],
      ["Criar relatório de fluxo de caixa", "substitui a explicação manual de movimentos e projeções", "narrativa de caixa, drivers e alertas"],
      ["Planejar cobrança e acompanhamento de inadimplência", "substitui a organização manual de carteira e cadência", "segmentação, mensagens e regras de escalonamento"],
      ["Revisar política de reembolso", "substitui a primeira estrutura de regras e exemplos", "política clara, exceções e FAQ"],
      ["Preparar análise de rentabilidade por produto", "substitui a organização inicial de custos e receita", "quadro de rentabilidade, hipóteses e decisões"],
      ["Criar narrativa para comitê financeiro", "substitui o resumo executivo de dados complexos", "one-pager, riscos, opções e recomendação"],
      ["Montar checklist de fechamento financeiro", "substitui memória individual de tarefas de fechamento", "checklist, donos, evidências e datas"],
      ["Analisar anomalias em transações", "substitui a primeira triagem de desvios em dados", "lista de exceções, sinais e investigação"],
      ["Preparar avaliação de fornecedor", "substitui a síntese manual de custo, risco e valor", "scorecard financeiro, contratual e operacional"],
      ["Organizar premissas de planejamento anual", "substitui a coleta desconexa de hipóteses de áreas", "registro de premissas, fonte e responsável"],
      ["Criar explicação de indicadores financeiros", "substitui a tradução de métricas para público não financeiro", "glossário, narrativa e exemplos de decisão"],
      ["Planejar revisão de preços", "substitui a primeira estrutura de cenário e impacto", "cenários de preço, impactos e validações"],
      ["Transformar planilha em update de diretoria", "substitui a conversão manual de tabelas em narrativa", "resumo executivo, destaques e decisões"],
      ["Preparar documentação de controle interno", "substitui a estruturação inicial de evidências e procedimentos", "controle, risco, evidência e frequência"],
    ],
  },
  {
    id: "juridico-compliance-e-compras",
    name: "Jurídico, Compliance e Compras",
    audience: "jurídico interno, compliance, privacidade, compras, risco e governança",
    rationale: "Agrupa fluxos documentais de alta complexidade e risco, em que IA deve organizar, comparar e encaminhar — nunca substituir análise profissional.",
    inputs: "contratos, políticas, cláusulas aprovadas, matriz de riscos, normas aplicáveis, dados de fornecedor e histórico de negociação",
    toolOptions: ["ChatGPT Enterprise, Claude Enterprise ou Gemini for Workspace", "sistema de CLM, GRC ou gestão de compras", "Google Docs, Microsoft 365 ou Notion", "planilha de riscos, base de políticas ou DMS"],
    process: ["Defina jurisdição, tipo de documento, confidencialidade, propósito e responsável jurídico pelo resultado.", "Use apenas fontes autorizadas e versões controladas; remova dados pessoais ou sigilosos quando necessário.", "Peça extração estruturada de cláusulas, obrigações, lacunas, prazos e perguntas — não conclusões definitivas.", "Valide cada achado com profissional habilitado, política interna e fonte normativa aplicável.", "Registre decisões, aprovações, exceções e versão final em sistema controlado.", "Atualize playbooks e cláusulas aprovadas a partir de padrões recorrentes identificados."],
    review: "A IA não fornece aconselhamento jurídico nem substitui validação de advogado, DPO, compliance ou responsável por compras.",
    entries: [
      ["Resumir contrato para revisão jurídica", "substitui a primeira leitura de cláusulas e prazos", "resumo estruturado, obrigações e perguntas"],
      ["Comparar versões de contrato", "substitui a comparação inicial de alterações extensas", "matriz de mudanças, impacto e validação"],
      ["Criar checklist de due diligence de fornecedor", "substitui a coleta inicial de evidências de terceiro", "checklist, evidências, riscos e pendências"],
      ["Mapear obrigações de contrato ativo", "substitui o acompanhamento manual de marcos e deveres", "calendário de obrigações, donos e alertas"],
      ["Preparar briefing de negociação contratual", "substitui a consolidação manual de posições e limites", "briefing, prioridades, fallback e aprovações"],
      ["Converter política em FAQ interno", "substitui a tradução manual de norma para linguagem clara", "FAQ com fonte, exceções e canal de escalonamento"],
      ["Triar solicitação de privacidade", "substitui a organização inicial de pedidos de titulares", "registro, dados envolvidos e encaminhamento"],
      ["Criar matriz de riscos de fornecedor", "substitui a primeira estrutura de avaliação de terceiros", "matriz de risco, evidência e ação"],
      ["Preparar resposta a questionário de compliance", "substitui a busca dispersa por evidências aprovadas", "respostas, fontes e pontos de revisão"],
      ["Analisar cláusulas de confidencialidade", "substitui a primeira leitura de NDA e restrições", "resumo de escopo, prazo, exceções e dúvidas"],
      ["Organizar evidências para auditoria", "substitui a coleta manual sem índice claro", "índice de evidências, fonte e responsável"],
      ["Criar playbook de aprovação de compras", "substitui regras de alçada pouco documentadas", "fluxo, limites, evidências e exceções"],
      ["Preparar minuta de escopo para fornecedor", "substitui o rascunho inicial de requisitos de contratação", "escopo, entregáveis, SLA e critérios de aceite"],
      ["Mapear requisitos de política interna", "substitui a leitura dispersa de documentos normativos", "mapa de requisitos, dono e lacunas"],
      ["Criar roteiro de investigação interna", "substitui a organização inicial de fatos e perguntas", "plano de investigação, preservação e escalonamento"],
      ["Resumir edital ou RFP para decisão", "substitui a triagem inicial de exigências extensas", "quadro de requisitos, riscos e decisão go/no-go"],
      ["Avaliar risco de uso de ferramenta de IA", "substitui a primeira análise de fornecedor e dados", "questionário, risco, controles e decisão"],
      ["Preparar comunicado de política atualizada", "substitui a redação isolada de mudanças internas", "comunicado, FAQ, treinamento e aceite"],
      ["Criar registro de exceção de processo", "substitui a documentação informal de desvios aprovados", "registro de exceção, justificativa e validade"],
      ["Organizar base de cláusulas aprovadas", "substitui a busca manual por linguagem de contrato", "biblioteca de cláusulas, contexto e responsável"],
    ],
  },
  {
    id: "pessoas-rh-e-aprendizagem",
    name: "Pessoas, RH e Aprendizagem",
    audience: "recursos humanos, talent acquisition, desenvolvimento, people ops e liderança de pessoas",
    rationale: "Apoia comunicação, aprendizagem e processos de pessoas sem automatizar julgamento sobre contratação, desempenho ou decisões sensíveis.",
    inputs: "descrições de cargo, políticas, competências, pesquisas internas, feedbacks autorizados, plano de cargos e materiais de treinamento",
    toolOptions: ["ChatGPT, Claude ou Gemini", "ATS, HRIS ou LMS", "Notion, Google Docs ou Microsoft 365", "Miro, Figma ou ferramenta de pesquisa"],
    process: ["Defina público, finalidade, política aplicável e quais decisões continuam exclusivamente humanas.", "Use informações autorizadas e minimizadas; remova identificadores pessoais quando não forem necessários.", "Estruture o material com critérios claros, linguagem inclusiva e campos para revisão de RH e liderança.", "Revise vieses, promessas, confidencialidade e aderência trabalhista antes de distribuir ou decidir.", "Publique em canal oficial com responsável, data de revisão e forma de tirar dúvidas.", "Colete feedback e atualize materiais, sem transformar a saída de IA em avaliação automática de pessoas."],
    review: "Nunca use IA como decisora autônoma de contratação, promoção, desligamento, remuneração ou avaliação de desempenho.",
    entries: [
      ["Criar descrição de vaga baseada em competência", "substitui o primeiro rascunho de anúncio de posição", "job description inclusiva, requisitos e critérios"],
      ["Montar plano de onboarding de 30 dias", "substitui a organização manual de entrada de pessoa", "plano, materiais, responsáveis e marcos"],
      ["Transformar política interna em guia prático", "substitui a tradução manual de norma para rotina", "guia, FAQ e caminhos de suporte"],
      ["Criar trilha de aprendizagem por função", "substitui a primeira organização de desenvolvimento", "trilha, habilidades, recursos e evidências"],
      ["Sintetizar pesquisa de clima", "substitui a categorização inicial de comentários", "temas, sinais, limites e ações"],
      ["Preparar roteiro de entrevista estruturada", "substitui perguntas improvisadas por vaga", "roteiro, rubrica e orientações de registro"],
      ["Criar matriz de competências", "substitui a primeira definição de expectativas por nível", "matriz, evidências e revisão de liderança"],
      ["Planejar comunicação de mudança organizacional", "substitui mensagens fragmentadas para equipes", "plano de comunicação, FAQs e gestores"],
      ["Montar kit de liderança para feedback", "substitui materiais genéricos de conversa de desempenho", "roteiro, exemplos e limites éticos"],
      ["Organizar perguntas frequentes de benefícios", "substitui a coleta dispersa de dúvidas de colaboradores", "FAQ com fonte e canal de escalonamento"],
      ["Criar plano de treinamento de ferramenta", "substitui a estruturação inicial de capacitação", "trilha, exercícios, materiais e avaliação"],
      ["Preparar briefing de sucessão", "substitui a coleta informal de riscos de continuidade", "briefing de função, riscos e plano de desenvolvimento"],
      ["Sintetizar feedback de desligamento", "substitui a categorização manual de entrevistas de saída", "temas, padrões e recomendações"],
      ["Criar roteiro de reunião 1:1", "substitui agendas genéricas de gestão", "perguntas, registro e próximos passos"],
      ["Planejar reconhecimento de equipe", "substitui a coleta solta de histórias e critérios", "campanha, critérios, mensagens e aprovação"],
      ["Criar guia de comunicação inclusiva", "substitui a primeira estrutura de boas práticas", "guia, exemplos, anti-padrões e revisão"],
      ["Organizar base de conhecimento de RH", "substitui a estrutura inicial de materiais internos", "taxonomia, artigos prioritários e governança"],
      ["Preparar pesquisa pós-onboarding", "substitui a criação solta de perguntas de integração", "pesquisa, janela de envio e plano de leitura"],
      ["Montar plano de mobilidade interna", "substitui a primeira organização de critérios e processo", "fluxo, habilidades, comunicação e equidade"],
      ["Criar playbook de recrutamento com IA responsável", "substitui a orientação dispersa de uso de IA em TA", "playbook, limites, revisão humana e auditoria"],
    ],
  },
  {
    id: "dados-tecnologia-e-engenharia",
    name: "Dados, Tecnologia e Engenharia",
    audience: "dados, BI, analytics, engenharia, TI, segurança e desenvolvimento",
    rationale: "Combina fluxos técnicos de análise, documentação, qualidade e entrega com controles explícitos de revisão, testes e segurança.",
    inputs: "documentação técnica, esquema de dados, logs, tickets, repositório, requisitos, métricas e políticas de segurança",
    toolOptions: ["ChatGPT, Claude ou Gemini", "GitHub Copilot, Cursor ou IDE com IA", "BigQuery, Snowflake, Databricks ou BI", "Jira, Linear, GitHub, Confluence ou Notion"],
    process: ["Defina ambiente, dados permitidos, requisito técnico, risco e critério de aceite antes de gerar qualquer saída.", "Forneça contexto mínimo necessário: esquemas, exemplos sintéticos, documentação e comportamento esperado.", "Gere proposta, consulta, código ou documentação em bloco revisável e com hipóteses explícitas.", "Execute revisão por par, testes, análise de segurança e validação com dados apropriados antes de produção.", "Registre decisão, mudança, limitação e rollback no sistema de engenharia ou dados.", "Monitore resultado, erro, custo e impacto para atualizar o playbook técnico."],
    review: "Nunca envie segredos, dados pessoais, código proprietário não autorizado ou execute saída de IA em produção sem revisão e testes.",
    entries: [
      ["Converter requisito em especificação técnica", "substitui o primeiro rascunho de documento de implementação", "spec, interfaces, critérios e riscos"],
      ["Criar plano de investigação de incidente", "substitui a organização inicial de logs e hipóteses", "plano, linha do tempo, hipóteses e evidências"],
      ["Gerar plano de teste para funcionalidade", "substitui a lista manual de cenários iniciais", "casos de teste, dados e critérios de aceite"],
      ["Documentar API a partir de código", "substitui a primeira estrutura de documentação técnica", "guia de API, exemplos e limites"],
      ["Revisar pull request com checklist", "substitui parte da triagem repetitiva de mudanças", "checklist de qualidade, risco e perguntas"],
      ["Traduzir pergunta de negócio em consulta", "substitui a conversão inicial de necessidade em SQL", "consulta proposta, premissas e validação"],
      ["Investigar anomalia em métrica", "substitui a primeira leitura de variação em dashboard", "hipóteses, cortes de dados e plano de verificação"],
      ["Criar dicionário de dados", "substitui a documentação fragmentada de campos", "dicionário, origem, uso e qualidade"],
      ["Planejar migração de sistema", "substitui o rascunho inicial de etapas e rollback", "plano de migração, riscos, testes e reversão"],
      ["Sintetizar ticket técnico para stakeholder", "substitui a tradução manual de problema técnico", "resumo, impacto, opções e próximo update"],
      ["Criar runbook de operação", "substitui a dependência de conhecimento tácito", "runbook, gatilhos, comandos e escalonamento"],
      ["Estruturar threat model inicial", "substitui a primeira organização de superfícies de risco", "ameaças, controles e perguntas para segurança"],
      ["Preparar post-mortem técnico", "substitui a montagem manual de narrativa de incidente", "linha do tempo, causa, ações e prevenção"],
      ["Planejar experimento de dados", "substitui a estruturação solta de hipótese analítica", "hipótese, dados, método e critérios"],
      ["Criar plano de observabilidade", "substitui a escolha dispersa de métricas e alertas", "SLIs, SLOs, alertas e responsáveis"],
      ["Revisar qualidade de dataset", "substitui a checagem inicial de dados brutos", "testes de qualidade, anomalias e plano"],
      ["Converter reunião técnica em backlog", "substitui a passagem manual de decisão para tickets", "tickets, critérios, dependências e donos"],
      ["Criar briefing para automação interna", "substitui pedidos vagos para engenharia ou no-code", "requisitos, eventos, dados, erro e auditoria"],
      ["Preparar proposta de arquitetura", "substitui a primeira comparação de alternativas técnicas", "opções, trade-offs, risco e decisão"],
      ["Documentar padrão de engenharia reutilizável", "substitui a consolidação manual de boas práticas", "padrão, contexto, exemplos e anti-padrões"],
    ],
  },
  {
    id: "lideranca-estrategia-e-consultoria",
    name: "Liderança, Estratégia e Consultoria",
    audience: "liderança, estratégia, consultoria, fundadores, planejamento e transformação",
    rationale: "Dá estrutura a decisões, pesquisas, diagnósticos e alinhamento executivo sem delegar julgamento estratégico à IA.",
    inputs: "metas, dados de negócio, pesquisas, relatórios, entrevistas, cenários, atas e documentos de contexto",
    toolOptions: ["ChatGPT, Claude ou Gemini", "Perplexity, busca do Google ou base interna", "Notion, Google Docs ou PowerPoint", "Miro, FigJam, planilha ou ferramenta de BI"],
    process: ["Defina a decisão, horizonte, stakeholders, critérios e limites da análise antes de abrir as ferramentas.", "Reúna fontes internas e externas, identifique qualidade da evidência e mantenha links ou referências para validação.", "Peça síntese em formato de opções, trade-offs, cenários e perguntas em aberto — não uma resposta única definitiva.", "Revise suposições com os donos do negócio e desafie a recomendação com evidências contrárias.", "Converta a decisão em plano com responsáveis, métricas, riscos e cadência de acompanhamento.", "Registre o racional para que a organização consiga aprender com o que funcionou e com o que não funcionou."],
    review: "A IA pode estruturar opções; a responsabilidade por decisão estratégica, pessoas, orçamento e risco continua humana.",
    entries: [
      ["Criar memo de decisão executiva", "substitui a organização inicial de contexto e opções", "memo com decisão, evidência, trade-offs e pedido"],
      ["Preparar análise de mercado", "substitui a primeira coleta e síntese de sinais externos", "mapa de mercado, fontes, hipóteses e lacunas"],
      ["Montar plano estratégico trimestral", "substitui a consolidação inicial de objetivos e iniciativas", "plano trimestral, métricas, donos e cadência"],
      ["Criar narrativa para conselho", "substitui a transformação manual de operação em atualização executiva", "deck outline, narrativa, riscos e decisões"],
      ["Estruturar diagnóstico de negócio", "substitui a primeira organização de dados e entrevistas", "diagnóstico, hipóteses, evidências e próximos passos"],
      ["Planejar workshop de alinhamento", "substitui a montagem improvisada de agenda e dinâmicas", "agenda, materiais, perguntas e saídas"],
      ["Criar matriz de priorização estratégica", "substitui a comparação solta de iniciativas", "matriz, critérios, pesos e recomendação"],
      ["Sintetizar entrevistas com stakeholders", "substitui a leitura manual de pontos de vista diversos", "temas, conflitos, decisões e perguntas"],
      ["Preparar plano de entrada em novo mercado", "substitui a primeira estrutura de hipótese e validação", "plano, segmentos, riscos e experimentos"],
      ["Analisar concorrência para decisão", "substitui a comparação dispersa de movimentos de mercado", "mapa competitivo, fontes e implicações"],
      ["Criar cenário de transformação", "substitui a narrativa inicial de mudança operacional", "cenários, capacidades, riscos e marcos"],
      ["Preparar proposta de consultoria", "substitui o primeiro rascunho de escopo e metodologia", "proposta, entregáveis, premissas e próximos passos"],
      ["Montar plano de pesquisa para due diligence", "substitui a lista desconexa de perguntas e fontes", "plano de investigação, hipóteses e evidências"],
      ["Criar mapa de stakeholders", "substitui a organização inicial de influência e comunicação", "mapa, interesses, riscos e abordagem"],
      ["Desenhar OKRs com cadeia de evidência", "substitui a redação genérica de objetivos", "OKRs, métricas, iniciativas e revisões"],
      ["Sintetizar relatório longo para liderança", "substitui a leitura inicial de documento extenso", "sumário executivo, decisões e riscos"],
      ["Preparar narrativa de mudança", "substitui a comunicação improvisada de transformação", "narrativa, públicos, objeções e canal"],
      ["Criar plano de crise reputacional", "substitui a primeira estrutura de resposta e governança", "cenários, mensagens, aprovadores e cadência"],
      ["Avaliar portfólio de iniciativas", "substitui a revisão manual de projetos desconectados", "mapa de portfólio, impacto, risco e decisão"],
      ["Preparar reunião de revisão estratégica", "substitui a coleta manual de insumos para decisão", "agenda, pre-read, perguntas e registro de decisões"],
    ],
  },
];

function slugify(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function promptFor(category, entry, slug) {
  return `# Prompt — ${entry[0]}

## Como usar

Cole este prompt em **${category.toolOptions[0]}**. Antes, substitua todos os campos entre colchetes por informações reais e autorizadas. Se usar uma ferramenta de pesquisa, anexe ou cole as fontes antes de solicitar a síntese.

## Prompt

Você é um(a) especialista em **${category.audience}**. Ajude a executar o workflow **“${entry[0]}”**.

### Objetivo

${entry[1]}. O resultado esperado é: **${entry[2]}**.

### Contexto e entradas

Use apenas estas informações e deixe explícito o que estiver ausente:

- Objetivo de negócio: [objetivo]
- Público, área ou conta envolvida: [público]
- Contexto atual: [contexto]
- Fontes e dados autorizados: [cole links, notas, tabelas ou trechos]
- Restrições e políticas: [restrições]
- Prazo e responsável pela decisão: [prazo e responsável]

### Processo obrigatório

1. Liste as entradas recebidas, lacunas e premissas antes de propor qualquer saída.
2. Separe **fatos confirmados**, **interpretações**, **hipóteses** e **perguntas em aberto**.
3. Produza uma primeira versão do artefato em seções claras e reutilizáveis.
4. Sugira, no máximo, três alternativas quando houver trade-offs reais.
5. Indique o que precisa de revisão humana antes de ser compartilhado ou executado.
6. Entregue um checklist final de qualidade e o próximo passo objetivo.

### Formato de saída

1. Resumo executivo em até 8 linhas.
2. Artefato: ${entry[2]}.
3. Evidências e fontes usadas.
4. Riscos, lacunas e validações humanas obrigatórias.
5. Próximas ações com responsável e prazo sugeridos.

### Guardrail específico

${category.review}
`;
}

function skillFor(category, entry, slug) {
  return `# Skill — ${entry[0]}

## Identidade

**ID:** ${slug}

**Categoria:** ${category.name}

**Trabalho substituído ou acelerado:** ${entry[1]}.

**Artefato final:** ${entry[2]}.

## Papel da IA

Organizar contexto, estruturar uma primeira versão, identificar lacunas e preparar material revisável. A IA não toma a decisão final nem executa ações irreversíveis.

## Entradas mínimas

${category.inputs}.

## Fluxo completo

${category.process.map((step, index) => `${index + 1}. ${step}`).join("\n")}

## Ferramentas intercambiáveis

| Camada | Opções |
|---|---|
| Raciocínio e redação | ${category.toolOptions[0]} |
| Pesquisa ou contexto | ${category.toolOptions[1]} |
| Espaço de trabalho | ${category.toolOptions[2]} |
| Automação opcional | ${category.toolOptions[3]} |

Use o caminho mínimo com uma ferramenta de raciocínio e um documento. Use o caminho integrado quando for preciso buscar contexto, registrar o resultado e disparar uma tarefa em outro sistema.

## Saída esperada

O resultado deve incluir resumo executivo, artefato principal, fontes ou dados utilizados, lacunas, riscos e próximo passo com responsável.

## Critérios de qualidade

- Não inventa fatos, números, políticas, compromissos ou fontes.
- Distingue dado, hipótese e recomendação.
- Mantém linguagem adequada ao público e ao canal.
- Permite auditoria: mostra entradas, versão e responsável pela revisão.
- Pode ser adotado por outra pessoa sem depender da memória de quem criou.

## Revisão humana obrigatória

${category.review}
`;
}

function workflowFor(category, entry, index) {
  const slug = `${category.id}-${String(index + 1).padStart(2, "0")}-${slugify(entry[0])}`;
  const estimatedMinutes = 20 + ((index % 4) * 10);
  return {
    id: slug,
    slug,
    title: entry[0],
    categoryId: category.id,
    category: category.name,
    replacedWork: entry[1],
    artifact: entry[2],
    estimatedMinutes,
    toolOptions: category.toolOptions,
    review: category.review,
    markdown: `---
id: ${slug}
title: "${entry[0]}"
category: "${category.name}"
type: workflow
estimated_minutes: ${estimatedMinutes}
status: draft
artifacts:
  - skill.md
  - prompt.md
---

# ${entry[0]}

> **Resultado:** ${entry[2]}.

## O trabalho que este workflow substitui ou acelera

${entry[1]}. Este workflow não elimina a responsabilidade humana: ele organiza as entradas, cria uma primeira versão revisável e registra o processo para que o time consiga repetir o resultado.

## Quando usar

Use quando houver contexto suficiente para iniciar a tarefa, uma pessoa responsável pela revisão e um destino claro para o artefato. Não use para decisões irreversíveis, para tratar dados não autorizados ou quando a política da empresa exigir um procedimento específico.

## Entradas necessárias

${category.inputs}.

## Ferramentas: escolha seu caminho

| Camada | Opções equivalentes | Uso no workflow |
|---|---|---|
| IA principal | ${category.toolOptions[0]} | Estruturar e redigir a primeira versão. |
| Contexto | ${category.toolOptions[1]} | Reunir fontes, registros e evidências. |
| Documento | ${category.toolOptions[2]} | Revisar, aprovar e deixar o resultado acessível. |
| Automação | ${category.toolOptions[3]} | Criar tarefa, registrar atualização ou avisar responsáveis. |

> **Caminho mínimo:** ferramenta de IA + documento compartilhado.  
> **Caminho integrado:** IA + fonte de contexto + workspace + automação de registro ou follow-up.

## Fluxo de implementação

${category.process.map((step, position) => `### ${position + 1}. ${step}\n\n**Ação prática:** adapte esta etapa ao objetivo “${entry[0]}”, registre a saída no documento de trabalho e só avance quando houver informação suficiente para a próxima decisão.`).join("\n\n")}

## Checklist antes de considerar concluído

- [ ] As entradas vieram de fontes autorizadas e estão identificadas.
- [ ] Fatos, hipóteses e recomendações estão separados.
- [ ] O artefato final é ${entry[2].toLowerCase()}.
- [ ] Existe responsável humano por revisão e decisão.
- [ ] Próximo passo, prazo e local de registro estão definidos.

## Revisão humana e limites

${category.review}

## Artefatos incluídos

- [Skill de implementação](./skill.md)
- [Prompt reutilizável](./prompt.md)
`,
    prompt: promptFor(category, entry, slug),
    skill: skillFor(category, entry, slug),
  };
}

const referenceMarkdown = `# Taxonomia do Workflow Hub

## Decisão de taxonomia

O portal deve ter **categorias por função profissional** como navegação principal, porque a busca começa pelo trabalho que a pessoa precisa executar: Marketing, Finanças, Produto, Jurídico ou Operações. A busca e os filtros secundários devem cruzar a função com temas como pesquisa, escrita, análise, automação, reuniões, tomada de decisão e compliance.

> Uma categoria principal responde “qual é a minha área?”. Uma tag responde “qual é o tipo de trabalho que quero resolver?”.

## Por que esta escolha

Pesquisas recentes apontam que o valor aparece quando IA é incorporada em workflows repetíveis e multietapas, e não apenas em usos isolados. A OpenAI relata integração mais profunda em fluxos entre funções e destaque de ganhos em finanças, analytics, comunicação e engenharia. A McKinsey identifica valor relevante em operações de clientes, marketing e vendas, engenharia de software e P&D. No Brasil, o Cetic.br observou aumento de adoção de IA entre empresas e crescimento de usos de linguagem natural, com ferramentas prontas como porta de entrada. [1] [2] [3]

| Ordem | Categoria | Papel no hub | Lógica de priorização |
|---:|---|---|---|
${categories.map((category, index) => `| ${index + 1} | ${category.name} | ${category.audience} | ${category.rationale} |`).join("\n")}

## Estrutura mínima de cada workflow

Todo item desta biblioteca contém objetivo, trabalho substituído, entradas, ferramentas intercambiáveis, fluxo completo, checklist de qualidade, revisão humana, prompt reutilizável e skill em Markdown. Isso reduz a dependência de uma ferramenta única e transforma um “prompt solto” em um processo reaplicável.

## Referências

[1]: https://openai.com/business/guides-and-resources/the-state-of-enterprise-ai-2025-report/ "The state of enterprise AI — OpenAI"
[2]: https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier "The economic potential of generative AI — McKinsey"
[3]: https://cetic.br/pt/noticia/uso-de-inteligencia-artificial-por-empresas-brasileiras-avanca-e-atinge-17-aponta-pesquisa-do-cetic-br/ "Uso de inteligência artificial por empresas brasileiras — Cetic.br"
`;

await rm(root, { recursive: true, force: true });
await mkdir(root, { recursive: true });
await writeFile(path.join(root, "README.md"), referenceMarkdown, "utf8");

const manifest = { generatedAt: new Date().toISOString(), version: "1.0.0", totalWorkflows: 0, categories: [], workflows: [] };

for (const category of categories) {
  const categoryDir = path.join(root, "workflows", category.id);
  await mkdir(categoryDir, { recursive: true });
  const categoryWorkflows = category.entries.map((entry, index) => workflowFor(category, entry, index));
  const categoryOverview = `# ${category.name}

## Para quem

${category.audience}.

## O que esta categoria resolve

${category.rationale}

## Workflows incluídos

${categoryWorkflows.map((workflow, index) => `${index + 1}. [${workflow.title}](./${workflow.slug}/workflow.md) — ${workflow.artifact}`).join("\n")}
`;
  await writeFile(path.join(categoryDir, "README.md"), categoryOverview, "utf8");
  for (const workflow of categoryWorkflows) {
    const workflowDir = path.join(categoryDir, workflow.slug);
    await mkdir(workflowDir, { recursive: true });
    await Promise.all([
      writeFile(path.join(workflowDir, "workflow.md"), workflow.markdown, "utf8"),
      writeFile(path.join(workflowDir, "prompt.md"), workflow.prompt, "utf8"),
      writeFile(path.join(workflowDir, "skill.md"), workflow.skill, "utf8"),
    ]);
    manifest.workflows.push({
      id: workflow.id,
      slug: workflow.slug,
      title: workflow.title,
      category: workflow.category,
      categoryId: workflow.categoryId,
      type: "workflow",
      status: "draft",
      estimatedMinutes: workflow.estimatedMinutes,
      artifact: workflow.artifact,
      files: {
        workflow: `workflows/${workflow.categoryId}/${workflow.slug}/workflow.md`,
        prompt: `workflows/${workflow.categoryId}/${workflow.slug}/prompt.md`,
        skill: `workflows/${workflow.categoryId}/${workflow.slug}/skill.md`,
      },
    });
  }
  manifest.categories.push({ id: category.id, name: category.name, count: categoryWorkflows.length });
}

manifest.totalWorkflows = manifest.workflows.length;
await writeFile(path.join(root, "workflow-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`Generated ${manifest.totalWorkflows} workflows across ${manifest.categories.length} categories in ${root}`);
