# Plano de implementação — Neuro App

Atualizado em 23/11/2026.

## Estado das fases

| Fase | Situação |
|---|---|
| 1. Fundação (arquitetura, design system, Supabase, migrações, auth) | Implementada |
| 2. Portal público (início, navegação, configurações sensoriais, chat) | Implementada |
| 3. IA funcional (provedores, prompt, mensagens rápidas, segurança, indisponibilidade) | Implementada; adaptador OpenAI testado com a API simulada; **chave OpenAI válida, mas a conta está sem créditos — nenhuma resposta real ainda** |
| 4. Atendimento profissional (painel, papéis, fila, Realtime, transferência, contas criadas pelo administrador) | Implementada; Realtime e transferência **verificados contra o Supabase real**; cadastro pelo administrador e painel do psicólogo verificados com navegadores |
| 5. Autorregulação (sons, upload, 5 jogos) | Implementada |
| 6. Finalização (privacidade, métricas, testes, docs) | Parcial (ver pendências) |

## Verificações executadas

- **Biblioteca (02/12/2026):** `npm run check` sem erros (172 testes: 11 de banco da Biblioteca — RLS, papéis,
  buckets, auditoria, restrições — e 39 unitários — links do YouTube, tipos e assinatura de arquivos, rotas de
  envio e de links assinados); E2E público 46/46 (desktop e celular). O fluxo E2E da equipe
  (`tests/e2e/library.spec.ts`) roda quando a migração estiver no Supabase.

- **Redesign Neuro App (23/11/2026)**: `npm run check` sem erros (118 testes de unidade, componentes e
  banco + build); `npm run test:e2e` com `E2E_SUPABASE=1`: 48/48 (desktop e celular), incluindo conversa
  iniciada sem etapa prévia, pedido de pessoa antes da primeira mensagem, painel de segurança em risco e
  redirecionamento de `/conversar`. Conferido no navegador (claro, escuro e 375 px, sem rolagem
  horizontal) com resposta real do Gemini. Visitantes de teste removidos do Supabase.

- `npm run typecheck`, `npx eslint src`, `npm run build`: sem erros.
- `npm test`: 57 testes (classificador de risco, prompt, contexto, provedor simulado, estado do chat,
  protocolo de streaming, validação, jogos, componentes, rota de mensagens com IA indisponível/humano ativo/descartes/CSRF).
- **Supabase real (projeto NeuroApp)**: migrações e seed aplicados; `scripts/smoke-supabase.mjs` passou 17/17
  (canais Realtime privados, intruso recusado, transferência, resposta atrasada da IA descartada, fila sem conteúdo);
  E2E do chat com visitante anônimo passou 6/6 (desktop e celular). Dados de teste removidos ao final.
- Contas de psicólogos criadas pelo administrador (e-mail e senha, sem CRP nem validação),
  migração `20261118000100_direct_staff_accounts` aplicada no Supabase real; autocadastro removido.
- Provedor Gemini (`@google/genai` 2.32.0) com filtros de segurança calibrados; testado com a API simulada.
- `npm run test:db`: 26 testes em PostgreSQL 17 (PGlite) com stubs de auth/realtime/storage: usuário não lê
  conversa de terceiros; admin sem papel clínico não lê conteúdo; psicólogo pendente bloqueado; duplo
  "assumir" → `already_claimed`; IA atrasada descartada após transferência; idempotência; escalonamento
  por risco; canais Realtime privados; exclusão real vs. retenção; exportação; funções internas não expostas.
  Esses testes encontraram e corrigiram um bug real de ordem de transição. A aplicação no Supabase real revelou
  outro: `close_conversation` não bloqueava quem não era dono quando a conversa não tinha profissional
  (comparação com NULL) — corrigido, com teste de regressão.
- `npm run test:all` (unitários + componentes + banco): 101 testes.
- `npm run test:e2e` com `E2E_SUPABASE=1`: 44/44 (portal, entrada de profissionais, chat e atendimento
  humano com dois navegadores: fila em tempo real, assumir, mensagens nos dois sentidos, IA em silêncio,
  finalizar; desktop e celular).

## Decisões arquiteturais

- **Biblioteca (02/12/2026):** papel novo `library_editor` em vez de uma flag — reaproveita a gestão de papéis,
  a sessão (`getStaffSession().canManageLibrary`) e as funções `admin_set_roles`/`admin_register_staff`; quem
  só tem esse papel não é clínico nem administrador. Vídeos e músicas na mesma tabela (`library_media`, campo
  `kind`). Envio direto ao bucket privado + confirmação no servidor (evita o limite de 4,5 MB do corpo nas
  funções da Vercel). Áudio de YouTube usa os controles do próprio player (sem a IFrame API, para não liberar
  scripts externos na CSP).

- **Aceite no primeiro envio** (23/11/2026): a tela "Antes de começar" foi removida. O aviso de IA,
  armazenamento, privacidade e emergência aparece junto ao campo de mensagem até a conversa começar; o
  envio registra o aceite da versão vigente (`CHAT_POLICY_VERSION`) como antes. **Revisar com o jurídico**
  se esse aceite atende à LGPD para dados sensíveis de saúde.
- **Mensagens rápidas**: a tabela `quick_messages` continua no banco, mas o chat usa só as três
  sugestões fixas de `src/features/chat/content.ts`.
- **Prompt**: nome do produto atualizado para Neuro App (`acolhimento-2026-11-23.1`).

- **Cache Components desativado**: rotas dependem de sessão e dados sensíveis; renderização dinâmica previsível.
- **Máquina de estados no banco** (`ai_active → waiting_human → human_active → closed → archived`;
  `human_requested` fundido em `waiting_human`). Transições com `SELECT … FOR UPDATE` e `state_version`.
- **IA nunca grava depois da transferência**: `commit_ai_message` exige versão inalterada, estado
  `ai_active|waiting_human` e que a mensagem respondida seja a mais recente; o cliente também aborta o stream.
- **Mensagem da pessoa gravada antes da IA**, idempotente por `client_message_id` → sem perda silenciosa.
- **Risco classificado no servidor** (regras versionadas, apenas IDs registrados, nunca conteúdo);
  `post_user_message`/`commit_ai_message` só para `service_role`.
- **Realtime Broadcast via gatilhos** em canais privados com RLS em `realtime.messages`; a fila não carrega conteúdo.
- **Separação gestão × clínica**: admin vê metadados; conteúdo apenas para psicólogo validado em conversa elegível; leitura auditada.
- **Sons demonstrativos gerados no navegador** (Web Audio) → biblioteca funcional sem arquivos nem links quebrados.
- **Limites de uso no banco** (funciona com várias instâncias serverless).

## Pendências (não concluídas)

- **Biblioteca:** migrações `20261202000100` e `20261202000200` aplicadas no Supabase de produção em 02/12/2026
  (via integração MCP); E2E completo da equipe passou contra o banco real. Limitações: músicas do YouTube não usam o controle de volume do Neuro App; o
  player incorporado pode sugerir vídeos do mesmo canal; DOCX/PPTX são conferidos como ZIP (a assinatura não
  distingue um do outro); não há envio de respostas pelos alunos nesta versão.

- **Documentos legais (23/11/2026)** — Política de privacidade e Termos de uso reescritos com base na LGPD,
  Marco Civil, CDC, Decreto 7.962/2013, ECA, ECA Digital (Lei 15.211/2025), Telessaúde (Lei 14.510/2022),
  LBI e Lei 12.764/2012 (textos do acervo ctresb/leis, que é conversão automática: conferir na fonte
  oficial). Consentimento específico e destacado (art. 11, I) e transferência internacional (art. 33, VIII)
  no aviso da primeira mensagem; versão `2026-11`. Pendente:
  - preencher `LEGAL_ENTITY` em `src/lib/legal.ts` (controlador, CPF/CNPJ, endereço, e-mails, encarregado);
  - ~~agendar a limpeza diária~~ — feito em 02/12/2026: job `neuro-app-retencao-diaria` (pg_cron, 03:30 UTC)
    executa `purge_expired_data()` no Supabase de produção;
  - Gemini no plano gratuito: o Google pode usar o conteúdo e revisores humanos podem ler. Para dados de
    saúde, ativar o faturamento e mudar `GEMINI_PLAN` para `"pago"`;
  - menores de 12 anos: não há verificação do consentimento dos pais (LGPD, art. 14, §§ 1º e 5º), por
    decisão do projeto (fins de estudo); ECA Digital art. 17 (supervisão parental) não implementado;
  - se o serviço passar a ser de pessoa jurídica com fins econômicos: guardar registros de acesso por
    6 meses (Marco Civil, art. 15) e avaliar relatório de impacto (LGPD, art. 38);
  - revisão por advogado(a) especializado(a) antes de uso com o público.

- Ainda não exercitado no Supabase real: upload de áudio (Storage), e-mails (
  convite, recuperação), MFA, telas de administrador e exclusão de conta pela interface.
- Excluir no Auth um profissional com atendimento ativo falha (a regra `human_active_requires_staff` impede).
  Use "Desativar acesso" no painel, que devolve os atendimentos à fila.
- Respostas reais da IA: adicionar créditos na conta OpenAI e mudar `AI_PROVIDER=openai`.
- As migrações foram aplicadas pela integração MCP (histórico com nomes próprios). Antes de usar
  `supabase db push`, alinhar o histórico com `supabase migration repair`.
- Testar provedores Anthropic/OpenAI com credenciais válidas (critério de aceite ainda não cumprido).
- Teste de concorrência verdadeiramente simultânea do "assumir" (PGlite é conexão única; validado sequencialmente).
- Revisão clínica: regras de risco (`src/lib/safety/risk-classifier.ts`), textos de segurança
  (`src/lib/safety/emergency.ts`), prompt de sistema. Documentar o protocolo de crise em `docs/`
  (referenciado nos comentários, ainda não escrito) e o changelog do prompt.
- Revisão jurídica: privacidade, termos, bases legais LGPD, prazos de retenção, política para crianças e adolescentes.
- MFA exigido também no banco (checar `aal2` nas políticas) — hoje exigido só no painel via `STAFF_REQUIRE_MFA`.
- CAPTCHA no login anônimo e rate limit específico para "tentar de novo" da IA.
- Imagem de capa para áudios (hoje: cor + ícone); edição de mensagens rápidas no painel (tabela e RLS prontas).
- Auditoria de acessibilidade com leitores de tela reais e axe; métricas por tipo de visitante mais detalhadas.
- Nonce na CSP (hoje `unsafe-inline` para scripts do Next).

## Riscos

- Classificação textual tem falsos negativos/positivos; não é diagnóstico.
- Dependência de provedores externos de IA (custos, retenção, transferência internacional).
- Disponibilidade humana real precisa de escala de plantão; o sistema informa honestamente quando não há ninguém.
