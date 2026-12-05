# Backend — Fiscalize

API REST do Fiscalize, consumida pelo app mobile. Cuida de autenticação, do registro e acompanhamento
das ocorrências (chamados), do encaminhamento ao órgão responsável e do painel dos gestores.

**Stack:** Node.js 22 · Express 5 · TypeScript · Prisma 7 · PostgreSQL · JWT · Jest + Supertest

- Documentação interativa (Swagger): `http://localhost:3000/docs`
- Health check: `http://localhost:3000/health`

---

## Como rodar

### Pré-requisitos

- Node.js 22
- PostgreSQL 14+ (local ou Docker)
- Redis é **opcional**: sem ele, o cache de métricas fica desligado e o resto funciona normalmente

Para subir o PostgreSQL com Docker:

```bash
docker run --name fiscalize-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=Fiscalize -p 5432:5432 -d postgres:16
```

### Passo a passo

```bash
npm install
```

Crie o arquivo `backend/.env` (as variáveis estão descritas [mais abaixo](#variáveis-de-ambiente)):

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/Fiscalize?schema=public"
JWT_SECRET="troque-por-uma-chave-secreta"
```

Aplique as migrações, popule o banco e suba o servidor:

```bash
npx prisma migrate deploy
npm run seed
npm run dev
```

Ou, num comando só, `npm run dev:local` (migrações + seed + servidor). Na raiz do repositório,
`npm run dev:local` prepara tudo e sobe também o agente de IA e o app ([README › Modo local](../README.md#modo-local)).

Passo a passo mais detalhado, com solução de problemas: [`COMO_RODAR_O_BACK.md`](COMO_RODAR_O_BACK.md).

### Usuários criados pelo seed

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | `admin@fiscalize.gov.br` | `Admin@123456` (configurável via `SEED_ADMIN_*`) |
| Cidadão | `cidadao@fiscalize.gov.br` | `Cidadao@123456` |
| Gestor | `gestor@fiscalize.gov.br` | `Gestor@123456` |

O seed também cria as 6 categorias (Infraestrutura, Água e Esgoto, Iluminação Pública, Saneamento
Básico, Sinalização e Outros Problemas), os órgãos de Recife/PE (EMLURB, COMPESA, CELPE, CTTU, SINFRA
e SEMC) e as regras que ligam cada categoria ao órgão responsável.

---

## Perfis e permissões

As permissões são **hierárquicas**: um perfil herda o acesso dos perfis abaixo dele.

```
Admin   → rotas de Admin + Gestor + Cidadão
Gestor  → rotas de Gestor + Cidadão
Cidadão → rotas de Cidadão
```

- O **cadastro público** (`/auth/register`) sempre cria um **Cidadão**. Qualquer campo `perfil` enviado
  é ignorado; apenas o Admin pode mudar o perfil de um usuário.
- O **cidadão** só vê, edita e remove as **próprias** ocorrências.
- **Gestor** e **Admin** atendem todas as ocorrências (o gestor não é vinculado a um órgão).
- Usuários **inativos** são bloqueados em todas as rotas autenticadas.

### Autenticação

O login retorna um **JWT** no corpo da resposta e também em um cookie `httpOnly`. O app mobile envia o token
no header:

```
Authorization: Bearer <token>
```

O logout revoga aquele token específico; outras sessões do mesmo usuário continuam válidas.

---

## Rotas

Todas as rotas, exceto cadastro, login e health check, exigem autenticação. Os corpos e as respostas
completos estão no Swagger (`/docs`).

### Autenticação — `/auth`

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/auth/register` | Cadastra um cidadão (`nome`, `email`, `senha`) |
| `POST` | `/auth/login` | Login (`email`, `senha`); retorna `{ id, nome, email, perfil, token, refreshToken }` |
| `POST` | `/auth/refresh` | Troca um `refreshToken` válido por um novo par `{ token, refreshToken }`; o refresh usado é revogado |
| `POST` | `/auth/logout` | Revoga o access token atual e o `refreshToken` enviado no corpo |
| `GET` | `/auth/me` | Dados do usuário logado |
| `POST` | `/auth/me/push-token` | Registra o token de push (Expo) do aparelho (`token`) |
| `DELETE` | `/auth/me/push-token` | Remove o token de push do aparelho (`token`), usado ao sair da conta |

Quando um gestor aceita, transfere, muda o status ou encerra um chamado, o cidadão recebe a atualização
por **e-mail** (via SMTP; sem `SMTP_HOST`, o e-mail aparece no log em desenvolvimento) e por **push** nos
aparelhos registrados (via [Expo Push](https://docs.expo.dev/push-notifications/sending-notifications/)).
A notificação também fica gravada na tabela `notificacao`.

### Ocorrências — `/demands`

| Método | Rota | Perfil | Descrição |
|---|---|---|---|
| `GET` | `/demands` | todos | Lista paginada. Filtros combináveis: `busca`, `status`, `categoria` (id), `uf`, `cidade`, `zona` (`Urbana`/`Rural`), `regiao` (texto livre no endereço, cidade ou UF), `page`, `limit`; valores inválidos retornam 400 |
| `POST` | `/demands` | Cidadão | Registra uma ocorrência |
| `GET` | `/demands/:id` | todos | Detalhe com histórico (`logs`) e fotos (`photos`) |
| `PUT` | `/demands/:id` | Cidadão (dono) | Edita título, descrição, categoria, endereço, coordenadas, estado, cidade e zona |
| `POST` | `/demands/:id/photos` | Cidadão (dono) | Adiciona uma foto (`{ "photo": "<base64>" }`, JPEG ou PNG, até ~15 MB; máximo 5 por demanda) |
| `DELETE` | `/demands/:id/photos/:photoId` | Cidadão (dono) | Remove uma foto |
| `DELETE` | `/demands/:id` | Cidadão (dono) ou Gestor | Remove (soft delete: o status vira `Fechado`) |
| `PATCH` | `/demands/:id/status` | Gestor | Altera o status (`status_id` com o valor do enum) |

Exemplo de criação:

```json
POST /demands
{
  "title": "Poste apagado",
  "description": "Rua escura há uma semana",
  "category_id": 3,
  "location": "Rua das Flores, 123",
  "latitude": -8.0476,
  "longitude": -34.877
}
```

**Regras de negócio**

- **Protocolo:** cada ocorrência recebe um protocolo no formato `DEM-AAAAMMDD-XXXX`.
- **Encaminhamento:** a ocorrência é enviada ao órgão definido pelas regras de competência da categoria.
  Se não houver regra, vai para o órgão vinculado à categoria.
- **Pesquisa:** `busca` procura no título, na descrição, no endereço e no protocolo, sem diferenciar
  maiúsculas de minúsculas.
- **Lista do cidadão:** mostra apenas as ocorrências dele. As removidas (`Fechado`) ficam ocultas, a menos
  que se filtre `status=Fechado`.
- **Bloqueio:** a ocorrência não pode mais ser editada, receber foto nem ser removida pelo cidadão quando
  está `Em Andamento`, `Resolvido` ou `Fechado`.
- **Histórico:** cada criação, edição, mudança de status e remoção fica registrada em `timeline_event`.
- **Foto:** o formato é validado pelo conteúdo do arquivo, não pela extensão. O arquivo fica em `uploads/`,
  é servido em `/uploads/<arquivo>`, e a foto anterior é apagada quando substituída.

**Status de uma ocorrência**

| Exibição (API/app) | Valor no banco (enum) |
|---|---|
| Aberto | `Aberto` |
| Em Análise | `Em_An_lise` |
| Aguardando | `Aguardando` |
| Em Andamento | `Em_Andamento` |
| Resolvido | `Resolvido` |
| Fechado | `Fechado` |

As respostas usam o texto de exibição. O filtro `status` de `GET /demands` usa o valor do enum.

### Categorias — `/categories`

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/categories` | Categorias ativas |
| `GET` | `/categories/:id` | Detalhe de uma categoria |

### Gestão de chamados — `/gestor` (perfis Gestor e Admin)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/gestor/dashboard` | Totais de chamados por status, atrasados e os atribuídos ao usuário |
| `GET` | `/gestor/equipe` | Gestores e admins ativos (possíveis responsáveis) |
| `GET` | `/gestor/chamados` | Fila de todos os chamados. Filtros combináveis: `status` (ou `Atrasados`), `busca`, `responsavel` (`meus` / `sem`), `categoria`, `uf`, `cidade`, `zona`, `limit` (padrão 20), `offset` |
| `GET` | `/gestor/chamados/:id` | Detalhe completo de um chamado (fotos, responsável, histórico) |
| `PUT` | `/gestor/chamados/:id/aceitar` | Assume o chamado (ou atribui a outro gestor/admin com `gestorDestinoId`) |
| `POST` | `/gestor/chamados/:id/comentarios` | Registra uma atualização (`mensagem`) no histórico e notifica o cidadão |
| `PUT` | `/gestor/chamados/:id/transferir` | Transfere o chamado para outro órgão (`orgaoId` e `justificativa` obrigatórios) |
| `PUT` | `/gestor/chamados/:id/status` | Atualiza o status (`status` no texto de exibição, ex.: `"Em Andamento"`; `justificativa` e `resolutionNote` são opcionais) |

### Métricas — `/metrics` (perfil Gestor)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/metrics/total-demands` | Total de chamados e contagem por status (aberta, em andamento, resolvida, encerrada) |
| `GET` | `/metrics/demands-by-category` | Chamados por categoria, com percentual (inclui categorias sem chamados) |
| `GET` | `/metrics/average-response-time` | Tempo médio entre a abertura e a resolução, em horas (`null` sem chamados concluídos) |

O painel do gestor no app consome as três rotas. Elas não calculam nada: leem o snapshot mais recente que
o pipeline de dados (Extract → Transform → Load) gravou em `metrics_snapshot` e devolvem `geradoEm`, a hora
em que ele foi gerado. O pipeline roda por um job agendado (padrão: a cada hora, `CRON_METRICS_SCHEDULE`),
por `npm run etl` e pela própria API quando um chamado mudou depois do último snapshot, quando ele passou de
`METRICS_SNAPSHOT_MAX_AGE_MINUTES` ou quando ainda não existe. Detalhes em
[Engenharia de Dados](../docs/engenharia-de-dados/README.md#2-arquitetura-dos-dados).

### Painel ambiental — `/environment` (perfis Gestor e Admin)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/environment/summary` | Clima atual, qualidade do ar, histórico de 7 dias e alertas de cada cidade da RMR |
| `GET` | `/environment/crossing` | Chuva de 7 dias cruzada com os chamados sensíveis à chuva, com a prioridade de cada cidade (só contagens) |
| `POST` | `/environment/refresh` | Dispara no Prefect a coleta das quatro cidades e invalida o cache; uma vez por minuto |
| `POST` | `/environment/ask` | Pergunta em português (`{ "pergunta": "..." }`), respondida por um modelo que consulta os dados via MCP |

Os dados vêm do banco do pipeline de dados ambientais (Neon), lido em conexão própria e somente leitura
(`NEON_DATABASE_URL`), separada do banco do Fiscalize, com cache de alguns minutos.

**Atualização sob demanda.** `POST /environment/refresh` pede ao Prefect do repositório do pipeline uma execução
por cidade. O backend não escreve no Neon: quem coleta e grava é o pipeline, por isso o servidor do Prefect e o
`agendar.py` precisam estar em execução (`ENVIRONMENT_PREFECT_API_URL`).

**Servidor MCP.** `src/mcp/` contém o servidor MCP `fiscalize-ambiental`, com seis tools somente leitura:
`listar_cidades`, `condicoes_atuais`, `historico_cidade`, `ranking_cidades`, `alertas_ativos` e `chamados_x_chuva`. Em
`POST /environment/ask` o backend é o cliente MCP: lista as tools pelo protocolo, entrega-as ao modelo
(`ENVIRONMENT_LLM_*`), executa as chamadas que ele pedir e devolve a resposta junto com as tools usadas.
O mesmo servidor roda sozinho por stdio para qualquer cliente MCP:

```bash
npx @modelcontextprotocol/inspector npm run --silent mcp
```

O comando abre o MCP Inspector no navegador, onde dá para listar e chamar as tools. O `--silent` é
necessário: sem ele o npm escreve o cabeçalho do script no stdout, que é o canal do protocolo MCP.

### Usuários — `/users` (perfil Gestor)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/users` | Lista usuários |
| `GET` | `/users/:id` | Detalhe de um usuário |

### Administração — `/admin` (perfil Admin)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/admin/organs` | Lista órgãos (também liberado para Gestor) |
| `POST` | `/admin/organs` | Cria órgão |
| `PUT` | `/admin/organs/:id` | Edita órgão |
| `PUT` | `/admin/organs/:id/:status` | Ativa ou inativa órgão |
| `GET` | `/admin/organs/:id/categories` | Categorias atendidas pelo órgão |
| `GET` | `/admin/users` | Lista usuários. Filtros: `busca` (nome ou e-mail), `role`, `status`, `page`, `limit` |
| `POST` | `/admin/users` | Cria usuário Cidadão ou Gestor (`name`, `email`, `password`, `role`) |
| `PATCH` | `/admin/users/:id/activate` | Ativa usuário |
| `PATCH` | `/admin/users/:id/deactivate` | Desativa usuário |
| `PATCH` | `/admin/users/:id/role` | Altera o perfil para `Cidadao` ou `Gestor` (não altera admins nem o próprio perfil). Vale na próxima requisição, sem novo login |
| `GET` | `/admin/routing-rules` | Lista regras de encaminhamento |
| `POST` | `/admin/routing-rules` | Cria regra |
| `PATCH` | `/admin/routing-rules/:id` | Edita regra |
| `DELETE` | `/admin/routing-rules/:id` | Remove regra |
| `GET` | `/admin/audit-logs` | Log de auditoria das ações administrativas |

---

## Erros

Todos os erros seguem o mesmo formato:

```json
{
  "error": "Você não tem permissão para editar esta demanda.",
  "statusCode": 403,
  "timestamp": "2026-09-29T01:38:32.682Z"
}
```

| Status | Quando |
|---|---|
| `400` | Dados inválidos ou campos obrigatórios faltando |
| `401` | Sem token, token inválido, expirado ou revogado, ou credenciais inválidas |
| `403` | Sem permissão (perfil, dono ou órgão diferente, status bloqueado) ou usuário inativo |
| `404` | Recurso não encontrado |
| `409` | Conflito (ex.: e-mail já cadastrado) |
| `500` | Erro interno |

---

## Banco de dados

O esquema completo está em [`prisma/schema.prisma`](prisma/schema.prisma) e as migrações em
[`prisma/migrations`](prisma/migrations). Principais tabelas:

| Tabela | Conteúdo |
|---|---|
| `usuario` | Dados de login, perfil (`Cidadao`, `Gestor`, `Admin`) e status (`Ativo`, `Inativo`) |
| `cidadao`, `gestor`, `admin` | Dados específicos de cada perfil (o gestor não é vinculado a órgão) |
| `chamado` | A ocorrência: protocolo, descrição, categoria, endereço, coordenadas, status, prioridade, SLA e foto |
| `timeline_event` | Histórico de cada chamado (criação, edição, status, remoção) |
| `categoria` | Categorias de problema |
| `orgao`, `orgao_categoria` | Órgãos públicos e as categorias que cada um atende |
| `regra_competencia`, `routing_rules` | Regras de encaminhamento por categoria e subcategoria |
| `notificacao`, `notification_preference` | Notificações ao cidadão |
| `audit_logs`, `usuario_audit` | Auditoria das ações administrativas |
| `metrics_snapshot` | Métricas consolidadas pelo job agendado |

Para inspecionar o banco num navegador: `npx prisma studio`.

---

## Testes

```bash
npm test
npm run test:unit
npm run test:api
```

Os testes unitários e de API usam um **mock do Prisma** e não precisam de banco. Os testes E2E, que rodam
contra o backend e o banco reais, ficam na raiz do repositório (`npm run test:e2e`). Veja
[`docs/testes-automatizados/TESTES.md`](../docs/testes-automatizados/TESTES.md) para o que cada nível cobre. Somando as duas suítes, a cobertura é de 93% das
linhas e 83% dos branches (meta MQ-02: 85% e 80%); para medir: `npx jest --coverage`.

---

## Scripts

| Script | Descrição |
|---|---|
| `npm run dev` | Servidor em desenvolvimento, com recarga automática |
| `npm run dev:local` | Aplica as migrações, roda o seed e sobe o servidor em desenvolvimento |
| `npm run dev:demo` | Igual ao `dev`, mas com `DEMO_MODE=true` |
| `npm run build` | Gera o Prisma Client e compila o TypeScript para `dist/` |
| `npm start` | Executa a versão compilada |
| `npm test` | Todos os testes (unitários + API) |
| `npm run test:unit` / `npm run test:api` | Cada nível separadamente |
| `npm run test:watch` | Testes em modo observação |
| `npm run migrate:deploy` | Aplica as migrações pendentes |
| `npm run prisma:migrate` | Cria uma nova migração a partir do schema (desenvolvimento) |
| `npm run prisma:generate` | Gera o Prisma Client |
| `npm run seed` | Popula o banco com os dados iniciais |
| `npm run etl` | Consolida as métricas manualmente |
| `npm run mcp` | Sobe o servidor MCP do painel ambiental por stdio |

---

## Variáveis de ambiente

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `DATABASE_URL` | sim | — | Conexão com o PostgreSQL |
| `JWT_SECRET` | sim | — | Chave de assinatura dos tokens |
| `JWT_EXPIRATION` | não | `15m` | Validade do access token |
| `REFRESH_TOKEN_TTL_DAYS` | não | `30` | Validade do refresh token, em dias |
| `PORT` | não | `3000` | Porta do servidor |
| `NODE_ENV` | não | `development` | Ambiente (`development` ou `production`) |
| `ALLOWED_ORIGINS` | em produção | — | Origens liberadas no CORS, separadas por vírgula |
| `FRONTEND_URL` | não | — | Origem extra liberada no CORS em desenvolvimento |
| `REDIS_URL` | não | — | Redis para o cache de métricas e para os contadores do rate limit e do bloqueio de login (sem ele, o cache fica desligado e os contadores ficam na memória do processo) |
| `NEON_DATABASE_URL` | não | — | Banco do pipeline de dados ambientais (Neon), **só leitura**, em conexão própria e separada do `DATABASE_URL`. Alimenta `GET /environment/summary` (painel ambiental); sem ele a rota responde `503` e o resto da API funciona normalmente |
| `ENVIRONMENT_CACHE_TTL_SECONDS` | não | `300` | Por quanto tempo o painel ambiental reaproveita a última consulta ao Neon, em segundos |
| `ENVIRONMENT_PREFECT_API_URL` | não | `http://127.0.0.1:4200/api` | API do Prefect que executa o pipeline, usada por `POST /environment/refresh`; inacessível, a rota responde `503` |
| `ENVIRONMENT_REFRESH_TIMEOUT_SECONDS` | não | `150` | Tempo máximo de espera pela coleta disparada, em segundos |
| `ENVIRONMENT_LLM_API_KEY` | não | — | Chave do modelo de chat (API compatível com a OpenAI) usado em `POST /environment/ask`. O modelo consulta os dados pelas tools do servidor MCP ambiental. Sem ela a rota responde `503` |
| `ENVIRONMENT_LLM_MODEL` | não | `gpt-6-luna` | Modelo usado nas perguntas do painel ambiental |
| `ENVIRONMENT_LLM_BASE_URL` | não | `https://api.openai.com/v1` | Endereço base da API compatível com a OpenAI |
| `ENVIRONMENT_LLM_REASONING_EFFORT` | não | `none` | Valor de `reasoning_effort` enviado ao modelo (o `gpt-6-luna` só aceita tools com `none`); vazio não envia o campo |
| `RATE_LIMIT_ENVIRONMENT_ASK_MAX` | não | `10` | Perguntas por IP por minuto em `POST /environment/ask` (`0` desliga) |
| `RATE_LIMIT_GLOBAL_MAX` | não | `300` | Requisições por IP por minuto em toda a API (`0` desliga) |
| `RATE_LIMIT_AUTH_MAX` | não | `100` | Tentativas por IP em 15 min nas rotas de autenticação sem sessão: cadastro, login, 2FA e recuperação de senha (`0` desliga) |
| `TRUST_PROXY` | atrás de proxy | — | Quantos proxies confiáveis ficam na frente da API (ex.: `1` com o Caddy do [deploy](../docs/deploy/README.md)). Sem isso, o rate limit vê todos os clientes com o IP do proxy |
| `SMTP_HOST` | em produção | — | Servidor SMTP para os e-mails de recuperação de senha (sem ele, em desenvolvimento o código é exibido no log do servidor) |
| `SMTP_PORT` | não | `587` | Porta SMTP (`465` usa TLS direto) |
| `SMTP_USER` / `SMTP_PASS` | não | — | Credenciais do SMTP |
| `MAIL_FROM` | não | `Fiscalize <SMTP_USER>` | Remetente dos e-mails. Se tiver só o nome (ex.: `Fiscalize`), o endereço usado é o do `SMTP_USER` |
| `DEMO_MODE` | não | `false` | Modo de demonstração: devolve o código da verificação em duas etapas na resposta do login e, no cadastro, avisa qual conta já usa a senha escolhida. Proibido em produção |
| `CRON_METRICS_SCHEDULE` | não | `0 * * * *` | Agenda (cron) do pipeline de métricas |
| `METRICS_SNAPSHOT_MAX_AGE_MINUTES` | não | `60` | Idade máxima do snapshot servido ao painel; mais velho que isso, a API roda o pipeline de novo |
| `SEED_ADMIN_EMAIL` | não | `admin@fiscalize.gov.br` | E-mail do admin criado pelo seed |
| `SEED_ADMIN_PASSWORD` | não | `Admin@123456` | Senha do admin criado pelo seed |
| `SEED_ADMIN_NAME` | não | `Administrador` | Nome do admin criado pelo seed |

> O app mobile não envia o header `Origin`, então o CORS não o afeta. Ele só é relevante para clientes web.

---

## Estrutura

```
backend/
├── prisma/
│   ├── schema.prisma        modelo do banco
│   ├── migrations/          migrações SQL
│   └── seed.ts              dados iniciais
├── src/
│   ├── server.ts            inicialização (porta, cron)
│   ├── app.ts               Express: middlewares e rotas
│   ├── config/              env, Prisma, CORS, Redis, cron, Swagger, uploads
│   ├── middlewares/         autenticação (JWT), perfis (requireRole) e erros
│   ├── routes/              definição das rotas por recurso
│   ├── controllers/         leitura da requisição e montagem da resposta
│   ├── services/            regras de negócio
│   ├── repositories/        consultas específicas (métricas, órgãos, regras)
│   ├── etl/                 extração, transformação e carga das métricas
│   ├── utils/               cache
│   └── tests/
│       ├── unit/            testes unitários
│       └── api/             testes de rotas (Supertest)
└── uploads/                 fotos das ocorrências (criada automaticamente, fora do git)
```

## Documentação complementar

- [`COMO_RODAR_O_BACK.md`](COMO_RODAR_O_BACK.md): configuração passo a passo, sem Docker para a API
- [`../docs/COMO_RODAR_COM_DOCKER.md`](../docs/COMO_RODAR_COM_DOCKER.md): projeto inteiro em containers
- [`docs/testes-automatizados/TESTES.md`](../docs/testes-automatizados/TESTES.md): estratégia e cobertura dos testes
- [`../docs/testes-automatizados/tas.md`](../docs/testes-automatizados/tas.md): política de manutenção da automação de testes
- [`../README.md`](../README.md): visão geral do projeto (backend + app)
