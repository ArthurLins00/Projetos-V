# Plano de Testes e Backlog de Automação

*Do escopo ao backlog priorizado, em seis decisões encadeadas.*

| Campo | Conteúdo |
| :---- | :---- |
| Equipe / Squad | `Equipe 6` |
| Produto / SUT | `Fiscalize` |
| Integrantes | `Arthur Borba Lins, Bruno Dornelas, Bruno Felipe Castilho, Felipe Cisneiros, Michelangelo Morais do Rego, Paulo Henrique Alves Pereira, Ramom de Oliveira Aguiar, Thyalles Araujo Campos, Victor Simas Azevedo de Almeida` |
| Data | `23/09/2026` |

---

## 1\. Escopo

*O que a atividade de teste se compromete a verificar, e o que ela declaradamente não verifica.*

Entra no escopo: os fluxos principais do produto ponta a ponta, as regras que protegem esses fluxos e o contrato que os sustenta, incluindo o comportamento do produto na fronteira quando uma dependência externa falha.

Fica fora do escopo: o comportamento de sistemas externos fora do controle da squad, os recursos físicos do dispositivo e o que custa mais do que devolve no prazo do projeto.

| Item | Dentro do escopo? | Motivo |
| :---- | :---- | :---- |
| `Registrar demandas` | `Sim` | `Fluxo principal` |
| `Login e cadastro de usuários.` | `Sim` | `Assegura o acesso e a participação do usuário no sistema.` |
| `Login por conta GOV.` | `Não` | `Por causa do CAPTCHA (Não sou um robô).` |
| `Login e cadastro de usuários inválidos.` | `Sim` | `Verificar de forma correta do “porque” está invalidando.` |
| `Todas as combinações de validação de campos.` | `Não` | `Essas regras podem ser verificadas separadamente por testes unitários.` |
| `Desempenho do hardware.` | `Não` | `Não desenvolve valor proporcional no escopo do projeto.` |
| `Testes de uso do GPS.` | `Sim` | `Será feito testes manuais, pela possível complexidade do teste.` |
| `Consulta às categorias e órgãos ativos.` | `Sim` | `Assegura que o módulo nunca recomende o encaminhamento para órgãos inativos.` |
| `Formato e tratamentos de erros da API` | `Sim` | `Contrato que sustenta a API e garante integração com o sistema principal.` |
| `Sessão com access token e refresh token (HU-01)` | `Sim` | `Regra que protege todos os fluxos autenticados; sem ela o app desloga o cidadão a todo momento.` |
| `Logout com revogação do token (HU-02)` | `Sim` | `Protege a sessão do cidadão em caso de aparelho perdido ou roubado.` |
| `Anexo de fotos ao chamado: tipo, tamanho e chamado inexistente (HU-03)` | `Sim` | `Evidência visual do problema; a validação do arquivo protege o servidor.` |
| `Disponibilidade e desempenho do bucket de armazenamento` | `Não` | `Serviço de terceiro fora do controle da squad; verificamos só a reação do backend quando o upload falha.` |
| `Roteamento do chamado pela localização e sinalização “fora de área” (HU-04)` | `Sim` | `Regra de negócio que decide qual órgão recebe o chamado.` |
| `Geocodificação reversa do Expo Location (endereço preenchido pelo GPS)` | `Não` | `Serviço de terceiro, não determinístico e fora do controle da squad.` |
| `Disparo de push na mudança de status e tolerância à falha do provedor (HU-05)` | `Sim` | `Contrato na fronteira: a mudança de status não pode falhar por causa do push.` |
| `Entrega efetiva da notificação pelo FCM no aparelho` | `Não` | `Comportamento do provedor e do sistema operacional, fora do controle da squad.` |
| `Listagem paginada, cursor e payload enxuto (HU-06)` | `Sim` | `Fluxo principal de acompanhamento; payload grande trava o app em rede móvel.` |
| `Criação idempotente com client_uuid e sincronização (HU-07)` | `Sim` | `Evita chamados duplicados em áreas com sinal instável.` |
| `Rotas versionadas /api/v1 (HU-08)` | `Sim` | `Contrato que mantém funcionando as versões antigas do app já publicadas.` |
| `CORS para app nativo e whitelist do painel (HU-09)` | `Sim` | `Se o CORS bloquear o app nativo, nenhum fluxo funciona.` |
| `Perfis, permissões e isolamento entre cidadãos` | `Sim` | `Regra que protege os fluxos: um cidadão não pode ver nem alterar o chamado de outro.` |
| `Atendimento pelo gestor (fila do órgão e mudança de status)` | `Sim` | `Fluxo principal do lado do órgão público; fecha o ciclo de vida do chamado.` |
| `Qualidade da foto da câmera no emulador Android` | `Não` | `Limitação conhecida da câmera virtual do emulador (foto sai preta), fora do controle da squad.` |
| `ETL de métricas e painel de métricas` | `Não` | `Não faz parte dos fluxos principais do cidadão; custa mais do que devolve no prazo do projeto.` |
| `Recuperação de senha por código enviado ao e-mail` | `Sim` | `Única forma de o cidadão recuperar o acesso sem suporte; o código protege a conta.` |
| `Edição do perfil e foto de perfil` | `Sim` | `Troca de e-mail e senha exige a senha atual; falha aqui permite tomar a conta de outra pessoa.` |
| `Aceite dos termos de uso` | `Sim` | `Condição para usar o app; o aceite registrado não pode regredir de versão.` |
| `Notificações na tela do app` | `Sim` | `Complementa o push (HU-05) e funciona mesmo sem device token registrado.` |
| `Gestão de perfis de usuário pelo administrador` | `Sim` | `Promover ou rebaixar gestor decide quem atende os chamados; um admin não pode alterar outro admin.` |
| `Assistente de IA (classificação, roteamento e acompanhamento de chamados)` | `Sim` | `Regras do produto aplicadas pelas ferramentas do agente; o modelo é substituído por cliente roteirizado e o Gemini real só é chamado fora de PR.` |
| `Qualidade das respostas em linguagem natural do modelo de IA` | `Não` | `Comportamento do provedor, não determinístico e fora do controle da squad; verificamos só o uso correto das ferramentas.` |

Verificação

- [x] Todo fluxo principal do produto aparece como `Sim`.
- [x] Toda linha `Não` tem motivo.

---

## 2\. Níveis de teste

*Em que altura do sistema cada condição é verificada, e quanto essa escolha custa.*

> Atividade: declarar no plano os níveis em que ele atua, com uma frase de justificativa por nível incluído e por nível excluído.

| Nível | O que responde | Dentro do plano? | Justificativa |
| :---- | :---- | :---- | :---- |
| Componente | A unidade isolada faz o que promete? | `Sim` | `As regras de negócio (autorização por perfil, edição/remoção por status, validação de foto e de cadastro) ficam em services e middlewares e rodam em ~2 s com Jest e o Prisma mockado.` |
| Integração de componentes | As partes conversam entre si corretamente? | `Sim` | `Jest + Supertest percorrem rota, middlewares, controller e service, verificando códigos HTTP e formato de erro sem depender de banco real.` |
| Sistema | O sistema inteiro entrega o comportamento esperado? | `Sim` | `As jornadas do cidadão e do gestor rodam contra backend e PostgreSQL reais (Playwright) e as telas no emulador (Maestro), cobrindo o que só aparece com tudo integrado.` |
| Integração de sistemas | O produto conversa bem com sistemas de terceiros? | `Não` | `Login GOV, FCM, bucket e geocodificação estão fora do escopo; o provedor é substituído por duplo e só verificamos a reação do produto quando ele falha.` |
| Aceite | O usuário real aceita o que foi entregue? | `Não` | `A squad não tem acesso a cidadãos e gestores reais de órgãos públicos no prazo do projeto.` |

---

## 3\. Riscos da atividade de teste

*O que pode dar errado na própria verificação, e enganar quem lê o resultado.*

> Atividade: montar a matriz de risco da atividade de teste.

*Na verificação manual: roteiro que deixa de ser executado quando o prazo aperta, execução inconsistente entre pessoas sem passo a passo definido, resultado registrado sem evidência que permita reconferir, caso aprovado por quem escreveu o código que ele verifica, repetição sem atenção.*

*Na verificação automatizada: teste instável, oráculo copiado do próprio SUT, duplo de teste que não representa o produto implantado, massa compartilhada entre casos, conjunto de casos verde que nunca soube ficar vermelho.*

*Uma forma mitiga o risco da outra. A exceção é quando o risco é interno a uma das formas: aí a mitigação vem de dentro dela.*

| Risco | Impacto | Prob. | Mitigação |
| :---- | :---- | :---- | :---- |
| `Execução manual sem evidência reconferível (GPS, câmera e push no device físico)` | `Médio` | `Alta` | `Passo a passo e resultado esperado no caso; print ou gravação de tela anexada à execução.` |
| `Teste automatizado instável (E2E Playwright e Maestro)` | `Alto` | `Média` | `Espera por condição (/health respondendo, extendedWaitUntil), nunca por tempo fixo; massa isolada por execução.` |
| `Massa de dados compartilhada gerando acoplamento entre testes` | `Alto` | `Média` | `Isolamento de dados por caso de teste e uso de transações limpas a cada execução automatizada (cada E2E cria cidadãos novos *@teste.fiscalize).` |
| `Roteiro manual ignorado` | `Alto` | `Alta` | `Automação regressiva para libertar tempo da equipe.` |
| `Conjunto de testes “verde” que nunca soube ficar vermelho` | `Alto` | `Média` | `Garantir a falha inicial antes da correção (TDD) ou aplicar testes de mutação para validar se a automação detecta alterações introduzidas no código.` |
| `Falta de cobertura dos cenários de exceção e limites (HTTP 400/401/413/422/503)` | `Alto` | `Baixa` | `Mapeamento direto de cada Critério de Aceite (CA) das HUs na matriz de rastreabilidade.` |
| `Duplo de teste que não representa o produto implantado` | `Alto` | `Média` | `Realização de testes de integração contra serviços/bancos reais e testes de contrato para validar interfaces (Prisma mockado nos níveis baixos, compensado pelo E2E com PostgreSQL real; FCM e bucket mockados com o formato real de erro do provedor).` |
| `Oráculo copiado do próprio SUT (resultado esperado tirado da resposta atual da API)` | `Alto` | `Média` | `Resultado esperado escrito a partir do CA da HU antes da execução; revisão cruzada do caso por outro integrante.` |
| `Caso aprovado por quem escreveu o código que ele verifica` | `Médio` | `Alta` | `Pull request com revisão obrigatória de outro integrante; quem implementa a funcionalidade não é o responsável pelo caso no backlog.` |
| `Repetição sem atenção nos roteiros manuais` | `Médio` | `Média` | `Rodízio de executores entre ciclos e checklist com resultado esperado a cada passo.` |
| `Teste escrito para funcionalidade que ainda não existe ficar “pulado” e esquecido` | `Médio` | `Média` | `Status “Bloqueado” no backlog com a dependência explícita; o caso volta para “A fazer” no mesmo PR que entrega a funcionalidade.` |

Verificação

- [x] Cada risco tem mitigação concreta.

---

## 4\. Casos de teste

*Derivados dos requisitos.*

### 4.1 Primeira rodada com IA

> Atividade: gerar casos de teste com IA, usando o prompt que a squad usaria hoje. Não corrigir a saída. Guardar o prompt e o resultado.

Prompt usado

```
Atue como QA. Escreva casos de teste para o sistema Fiscalize (registro de demandas de cidadãos usando GPS e consulta a API de órgãos). Faça os cenários de login, cadastro e registro de denúncia.
```

Saída recebida

Grave a saída íntegra, sem correção, em um arquivo próprio versionado no repositório e referencie aqui.

Arquivo: [`docs/testes-automatizados/ia/saida-rodada-1.md`](ia/saida-rodada-1.md)

Três perguntas sobre a saída

| Pergunta | Resposta | O que se observou na saída |
| :---- | :---- | :---- |
| A LLM identificou lacunas? | `Sim` | `Apontou que os requisitos não definiam o tamanho máximo para anexos nas demandas nem o que aconteceria caso o GPS estivesse desligado no dispositivo.` |
| Distribuiu os casos entre níveis? | `Não` | `Gerou a grande maioria como testes de sistema (E2E), ignorando testes de integração de API e de componentes do frontend.` |
| Indicou as técnicas de modelagem? | `Não` | `Apenas listou os caminhos felizes e tristes sem justificar se utilizou partição de equivalência ou análise do valor limite.` |

### 4.2 Segunda rodada

> Atividade: refazer o prompt com os quatro insumos e os três pedidos, comparar as duas saídas e registrar o que mudou.

Insumos fornecidos no prompt

- [x] Requisitos: as histórias de usuário e os critérios de aceite, na íntegra
- [x] Formato esperado: os campos exatos dos casos de testes: id, HU, CA, título, pré-condições, passos, resultados esperados, pós-condições
- [x] Escopo: o que está dentro e o que está fora
- [x] Níveis de teste: quais níveis o plano cobre

Prompt revisado

```
Atue como especialista em QA. Com base nos Requisitos Funcionais (RF-01 a RF-18), Regras de Negócio (RN-01 a RN-10) e Critérios de Aceite (1 a 12) do módulo Fiscalize fornecidos abaixo:

1. Gere primeiro a Matriz de Alocação de Níveis.
2. Gere a Tabela Intermediária de Derivação usando Técnicas de Modelagem (Partição de Equivalência, Valor Limite, Tabela de Decisão).
3. Gere a Matriz de Rastreabilidade com citação literal dos requisitos e sinalização de suposições.
4. Forneça os Casos de Teste cobrindo os níveis Componente, Integração e Sistema no formato: ID, HU/RF, CA, Título, Pré-condições, Passos, Resultado Esperado e Pós-condições. Escopo: Módulo de Triagem backend. Fora do escopo: Login, telas e serviços de terceiros.
```

O que mudou entre as duas saídas

`A segunda rodada distribuiu adequadamente os testes entre Componente, Integração e Sistema, reduzindo o custo de execução. Além disso, evitou alucinações marcando suposições explicitamente e garantiu cobertura total das regras de negócio (como gatilhos de prioridade crítica e erros HTTP).`

### 4.3 Matriz de alocação

*Pedida antes da geração dos casos.*

| Condição de teste | Nível responsável | Justificativa |
| :---- | :---- | :---- |
| `Validação de formato de e-mail, limites de caracteres e regras de senha no cadastro` | `Componente` | `Regras de validação estáticas e isoladas que possuem execução rápida, sem a necessidade de instanciar banco de dados ou rede.` |
| `Tratamento das respostas de erro e exceções da API (HTTP 400, 401, 429, 503)` | `Integração` | `Valida a resiliência do contrato entre as partes do sistema, garantindo que o backend lide bem com falhas antes de acionar a interface.` |
| `Filtragem e exclusão de órgãos inativos durante a consulta` | `Integração` | `Verifica se o módulo de triagem está interpretando corretamente os dados do banco/serviço e se a comunicação entre eles está funcional.` |
| `Fluxo completo de registro de demanda com anexo (respeitando o limite de tamanho) e GPS` | `Sistema` | `Valida o fluxo principal de ponta a ponta que entrega valor ao cidadão, integrando interface gráfica (frontend), backend e persistência.` |
| `Comportamento do aplicativo quando o GPS está desligado ou sem permissão concedida` | `Sistema` | `Depende da interação real com as permissões e o hardware do dispositivo móvel na fronteira do sistema.` |
| `Impedimento de login com credenciais inválidas ou não cadastradas` | `Integração` | `Requer a validação dos dados de entrada em conjunto com a verificação de registros no banco de dados para garantir o bloqueio.` |
| `Emissão, renovação, expiração e revogação de access/refresh token (HU-01, HU-02)` | `Integração` | `O ciclo do token atravessa rota, middleware de autenticação e armazenamento da sessão; isolado não prova a revogação.` |
| `Validação do arquivo de foto pela assinatura dos bytes, não pela extensão (HU-03)` | `Componente` | `Lógica pura sobre os primeiros bytes do arquivo; roda em milissegundos sem rede.` |
| `Limite de tamanho do upload (413) e chamado inexistente (404) (HU-03)` | `Integração` | `O limite é aplicado pelo parser do Express antes do controller; só aparece passando pela rota.` |
| `Decisão de roteamento por coordenada e “fora de área” (HU-04)` | `Componente` | `Regra de decisão do routingRuleService sobre ponto e área; a tabela de decisão inteira roda sem banco.` |
| `Push na mudança de status, usuário sem device token e FCM fora do ar (HU-05)` | `Integração` | `Verifica que a rota do gestor conclui mesmo com o duplo do FCM falhando; o provedor real fica fora do plano.` |
| `Paginação por cursor, cursor inválido e erro sem stack trace (HU-06)` | `Integração` | `Depende da consulta ao banco e do errorMiddleware formatando a resposta.` |
| `Reenvio com o mesmo client_uuid não duplica o chamado (HU-07)` | `Integração` | `A idempotência depende da restrição de unicidade no banco junto com o controller.` |
| `Rotas sob /api/v1 e tratamento de rota legada (HU-08)` | `Integração` | `É o roteamento do Express que responde; não há regra isolada para testar.` |
| `CORS: sem Origin, Origin na whitelist e Origin não autorizada (HU-09)` | `Integração` | `O middleware de CORS só é exercitado por requisição HTTP com os headers reais.` |
| `Autorização hierárquica por perfil com requireRole (HU-09)` | `Componente` | `Função pura sobre o perfil do token; a matriz completa roda em milissegundos.` |
| `Edição e remoção só pelo dono e só com status Aberto` | `Componente` | `Regra concentrada no demandService; a tabela de decisão perfil × dono × status roda sem HTTP.` |
| `Isolamento entre dois cidadãos (ver, editar, anexar foto, remover)` | `Sistema` | `Só com dois usuários reais e banco real se garante que o chamado do dono fica intacto.` |
| `Múltiplos dispositivos recebendo a push de fato` | `Sistema` | `Depende de dois aparelhos físicos e do FCM real; verificação manual antes do release.` |
| `Recuperação de senha: código, limite de tentativas e reuso` | `Integração` | `O código passa pela rota, pelo serviço e pelo envio de e-mail substituído por duplo.` |
| `Edição do perfil, foto de perfil e aceite dos termos` | `Integração` | `As regras ficam no controller e no authService; só a rota prova o código HTTP e o que é gravado.` |
| `Notificações na tela: listagem, não lidas e isolamento` | `Integração` | `A consulta filtra pelo usuário do token; isolado não prova que uma pessoa não marca a notificação de outra.` |
| `Promoção e rebaixamento de perfil pelo admin` | `Integração` | `Atravessa requireRole, controller e transação que cria o registro de gestor ou cidadão.` |
| `Assistente de IA no backend: autenticação e falha do agente` | `Integração` | `O backend repassa o JWT ao agente; só a rota prova os códigos 401, 502 e 503.` |
| `Ferramentas do agente: classificação, prioridade, roteamento e chamados similares` | `Componente` | `Funções puras sobre o texto e as coordenadas; o modelo é trocado por cliente roteirizado.` |
| `Pesquisa, filtros, detalhe com prazo e validação de região` | `Integração` | `Dependem da consulta montada pelo demandService e da validação no controller.` |
| `Fila, aceite e comentários do gestor` | `Integração` | `Rotas do gestor com requireRole e histórico gravado na mesma transação.` |
| `Telas de login, cadastro, sessão persistida e logout` | `Sistema` | `Só aparecem com o app real no emulador, o Metro e o backend no ar.` |
| `Cadastro, edição, status e categorias dos órgãos` | `Integração` | `Validação no service e códigos 400/404/409 no controller; só a rota prova o que é gravado e auditado.` |
| `Regras de competência: validação, duplicidade e edição parcial` | `Integração` | `As checagens consultam categoria, órgão e vínculo no banco; o duplo do Prisma cobre cada combinação.` |
| `Ativação, desativação e criação de usuários com auditoria` | `Integração` | `Atravessa requireRole, adminService e audit_logs na mesma requisição.` |
| `Indicadores operacionais (total, categoria, tempo médio) e cache Redis` | `Componente` | `Cálculo puro sobre os dados do repositório; o Redis é trocado por duplo para testar acerto, falha e TTL.` |
| `Health check do banco e do Redis` | `Integração` | `É a rota que o CI e o monitoramento consultam; o status HTTP depende do banco.` |
| `Tradução de erros em respostas HTTP` | `Componente` | `Função pura sobre o tipo do erro; cada código do Prisma roda em milissegundos.` |
| `Painel, fila filtrada e atendimento completo do gestor` | `Integração` | `Rotas do gestor com transação, histórico e notificação; o envio é trocado por duplo.` |
| `Validação de entrada do controller de autenticação` | `Componente` | `Regras sobre o corpo da requisição; o authService é trocado por duplo e cada ramo roda isolado.` |
| `Filtros por categoria e região combinados com status e pesquisa` | `Integração` | `A consulta é montada no backend; só a rota prova a combinação e a recusa de valores inválidos.` |

### 4.4 Tabela intermediária de derivação

*Uma linha por regra do requisito.*

| Regra | Técnica aplicável | Condições derivadas | Casos resultantes |
| :---- | :---- | :---- | :---- |
| `HU-01 CA-1: login válido devolve access token curto e refresh token longo` | `Tabela de decisão` | `e-mail existe × senha correta × usuário ativo → 200 com os dois tokens; senha errada → 401; e-mail inexistente → 401 com a mesma mensagem` | `TC-01, TC-02` |
| `HU-01 CA-2: refresh válido emite novo access token` | `Transição de estados` | `refresh emitido → usado dentro da validade → novo access token aceito na rota protegida` | `TC-03` |
| `HU-01 CA-3: refresh revogado ou expirado retorna 401` | `Partição de equivalência + Valor limite` | `refresh válido; expirado (validade − 1 s aceito, validade + 1 s recusado); revogado por logout` | `TC-04, TC-05` |
| `CT-06: access expirado retorna 401 com código token_expired` | `Partição de equivalência` | `sem token; malformado; expirado; revogado; válido` | `TC-06` |
| `HU-02 CA-1: logout marca o token como revogado` | `Transição de estados` | `sessão ativa → logout → token revogado; outra sessão do mesmo usuário continua ativa` | `TC-07, TC-08` |
| `HU-02 CA-2 / CT-09: token revogado ou ausente no logout retorna 401, nunca 500` | `Partição de equivalência` | `sem token; token expirado; token já revogado` | `TC-05, TC-09` |
| `HU-03 CA-1: imagem jpg/png válida é armazenada e associada ao chamado` | `Partição de equivalência` | `JPEG; PNG; base64 com prefixo data:image; várias imagens em sequência` | `TC-10, TC-14` |
| `HU-03 CA-2: tipo não suportado retorna 422` | `Partição de equivalência` | `.exe renomeado para .jpg; texto em base64; campo photo ausente` | `TC-11` |
| `HU-03 CA-3: arquivo acima do limite retorna 413` | `Análise do valor limite` | `limite − 1 byte (aceita); exatamente no limite (aceita); limite + 1 byte (413, nada gravado)` | `TC-12` |
| `CT-13 / CT-15: chamado inexistente e URL assinada expirada` | `Partição de equivalência` | `chamado existente; inexistente; URL dentro da validade; URL após a expiração` | `TC-13, TC-15` |
| `HU-04 CA-1: a localização é considerada no roteamento` | `Tabela de decisão` | `coordenada presente dentro da área × categoria com órgão ativo; coordenada ausente (fallback por categoria)` | `TC-16, TC-17` |
| `HU-04 CA-2: coordenada fora da área é sinalizada “fora de área”` | `Análise do valor limite` | `ponto dentro da área; ponto na borda; ponto a 1 m fora; outra cidade; outro país` | `TC-18` |
| `CT-19: busca por proximidade respeita o raio` | `Análise do valor limite` | `chamado a raio − 1 m (retorna); exatamente no raio; raio + 1 m (não retorna)` | `TC-19` |
| `HU-05 CA-1: push enviada ao mudar o status` | `Tabela de decisão` | `device token registrado (0, 1 ou 2 aparelhos) × provedor disponível ou fora do ar` | `TC-20, TC-21, TC-23, TC-24` |
| `HU-05 CA-2: usuário sem device token não faz a API falhar` | `Partição de equivalência` | `com token; sem token registrado` | `TC-22` |
| `HU-06 CA-1: primeira página devolve só o tamanho da página e um cursor` | `Análise do valor limite` | `total < limit; total = limit; total = limit + 1; última página` | `TC-25, TC-26` |
| `HU-06 CA-2: cursor inválido gera erro tratado, não 500` | `Partição de equivalência` | `cursor válido; corrompido; editado à mão; expirado` | `TC-27` |
| `CT-28 / CT-29: payload enxuto e cache condicional` | `Partição de equivalência` | `resposta com e sem relacionamentos; If-None-Match igual (304) e diferente (200)` | `TC-28, TC-29` |
| `HU-07 CA-1 e CA-2: mesmo client_uuid não duplica; client_uuid novo cria outro registro` | `Tabela de decisão` | `client_uuid novo; client_uuid repetido com mesmo payload; sem client_uuid` | `TC-30, TC-31, TC-32` |
| `HU-08 CA-1 e CA-2: /api/v1 funciona e rota legada tem tratamento claro` | `Partição de equivalência` | `/api/v1/demands; /demands sem prefixo; versão do app abaixo da mínima` | `TC-33, TC-34, TC-35` |
| `HU-09 CA-1 e CA-2: app nativo aceito e domínio não autorizado bloqueado` | `Partição de equivalência` | `sem Origin; Origin na whitelist; Origin fora da whitelist` | `TC-36, TC-37, TC-38` |
| `CT-39: perfil errado recebe 403 pelo requireRole` | `Tabela de decisão` | `perfil (Admin, Gestor, Cidadão, anônimo) × rota (Admin, Gestor, Cidadão)` | `TC-39` |
| `Cadastro: campos obrigatórios, e-mail válido e único, senha de 8 a 72 caracteres com maiúscula, minúscula, número e símbolo, perfil sempre Cidadão` | `Partição de equivalência + Valor limite` | `senha com 7, 8, 9, 72 e 73 caracteres; sem maiúscula, sem minúscula, sem número ou sem símbolo; e-mail sem @; e-mail duplicado; perfil/role/isAdmin = Admin` | `TC-40, TC-41` |
| `Editar e remover só enquanto o chamado não está em andamento` | `Tabela de decisão` | `perfil (Cidadão/Gestor) × dono (sim/não) × status (Aberto, Em Andamento, Resolvido, Fechado)` | `TC-42, TC-43` |
| `Encaminhamento só para categoria e órgão ativos` | `Partição de equivalência` | `categoria ativa; inativa; inexistente; órgão ativo; órgão inativo` | `TC-44` |
| `Captura de localização pelo GPS no aparelho` | `Partição de equivalência` | `permissão concedida; negada; GPS desligado; sem sinal` | `TC-45, TC-46` |
| `Gestor altera o status só de chamados do seu órgão` | `Partição de equivalência` | `status válido; inexistente (“Finalizado”); chamado inexistente; chamado de outro órgão` | `TC-47` |
| `Banco indisponível retorna 503` | `Partição de equivalência` | `banco no ar; banco fora do ar` | `TC-48` |
| `Recuperação de senha: código de 6 dígitos válido por 15 min, até 5 tentativas` | `Partição de equivalência + Valor limite` | `e-mail existente; inexistente (mesma resposta); código certo; errado; reutilizado; 5 tentativas (aceita) e 6ª (invalida); nova senha com 5 caracteres` | `TC-49` |
| `Edição do perfil: e-mail e senha exigem a senha atual` | `Tabela de decisão` | `campo alterado (nome, e-mail, senha) × senha atual (ausente, errada, certa) × e-mail livre ou em uso` | `TC-50` |
| `Foto de perfil: só JPEG ou PNG, troca apaga a anterior` | `Partição de equivalência` | `JPEG; não imagem; campo ausente; corpo acima de 100 KB; remoção` | `TC-51` |
| `Termos de uso: versão inteira positiva, aceite não regride` | `Partição de equivalência + Valor limite` | `nunca aceitou; versão 0; 1,5; texto; versão menor que a aceita; versão maior` | `TC-52` |
| `Notificações na tela: só as do próprio usuário` | `Partição de equivalência` | `todas; só não lidas; marcar a própria; marcar a de outra pessoa; id inválido; sem token` | `TC-53` |
| `Admin promove e rebaixa perfil, nunca de outro admin nem para Admin` | `Tabela de decisão` | `quem pede (Admin, Gestor) × alvo (Cidadão, Gestor, Admin) × perfil pedido (Gestor, Cidadão, Admin)` | `TC-54` |
| `Assistente de IA exige login e trata a falha do agente` | `Partição de equivalência` | `sem token; mensagem ou sessionId inválidos; agente no ar; agente fora do ar; agente falhando no modelo` | `TC-55` |
| `Agente classifica, prioriza e roteia a ocorrência` | `Tabela de decisão` | `texto com gatilho de emergência (com e sem acento) × categoria reconhecida ou não × coordenadas válidas ou não` | `TC-56` |
| `Pesquisa e filtros da listagem` | `Partição de equivalência` | `termo no título, descrição, endereço, protocolo ou categoria; maiúsculas; só espaços; status explícito; padrão sem Removidas` | `TC-57` |
| `Detalhe com histórico e prazo (SLA)` | `Partição de equivalência` | `chamado próprio; prazo depois da criação; histórico com a criação e as mudanças` | `TC-58` |
| `Região do chamado: UF válida, cidade não vazia, zona Urbana ou Rural` | `Partição de equivalência` | `UF válida em minúsculas; UF inexistente (XX); cidade só com espaços; zona fora da lista` | `TC-59` |
| `Remoção de foto e troca da capa` | `Partição de equivalência` | `foto existente; foto inexistente; remover a capa com outra foto restante` | `TC-60` |
| `Login de usuário inativo` | `Partição de equivalência` | `usuário Ativo; Inativo com senha correta` | `TC-61` |
| `Fila, aceite e comentários do gestor` | `Tabela de decisão` | `perfil (Cidadão, Gestor, Admin) × ação (listar, filtro meus, aceitar, comentar, mudar status) × responsável é gestor ou não` | `TC-62` |
| `Telas de login, cadastro, sessão e logout` | `Transição de estados` | `deslogado → login inválido → deslogado; cadastro → login → lista vazia; logado → reabrir → logado; logout → reabrir → deslogado` | `TC-63` |
| `Órgãos` | `Partição de equivalência` | `campos completos; faltando; sigla ou nome duplicado; órgão inexistente; status ativo, inativo ou desconhecido` | `TC-64` |
| `Regras de competência` | `Tabela de decisão` | `categoria existe × órgão principal existe e ativo × secundário existe × categoria vinculada × regra duplicada` | `TC-65` |
| `Ciclo de vida dos usuários` | `Transição de estados` | `ativo → desativado → ativo; ativo → ativar (409); admin → ativar/desativar (403); admin → desativar a si mesmo (403)` | `TC-66` |
| `Indicadores operacionais a partir do snapshot do pipeline` | `Partição de equivalência + Valor limite` | `nenhum, um e vários chamados concluídos; categoria sem chamados; total zero; snapshot recente, vencido, no formato antigo ou ausente; chamado alterado, criado ou apagado depois do snapshot; Redis disponível ou fora do ar` | `TC-67` |
| `Health check` | `Partição de equivalência` | `banco no ar × Redis no ar ou fora` | `TC-68` |
| `Consulta de usuários e categorias` | `Partição de equivalência` | `ID válido; fora do formato; inexistente; categoria inativa; banco falhando` | `TC-69` |
| `Tradução de erros` | `Partição de equivalência` | `AppError; cada código conhecido do Prisma; código desconhecido; erros de token, validação, e-mail duplicado e corpo grande` | `TC-70` |
| `Painel e fila do gestor` | `Partição de equivalência` | `filtro Todos, Atrasados, status válido ou desconhecido; responsável meus ou sem; chamado existente ou não` | `TC-71` |
| `Atendimento pelo gestor` | `Tabela de decisão` | `ação (status, aceitar, comentar, transferir) × dados completos × chamado existe × status anterior Aberto × órgão destino válido e diferente` | `TC-72` |
| `Validação da autenticação` | `Partição de equivalência` | `campo ausente, tipo errado, formato inválido, abaixo do mínimo; usuário autenticado ou não` | `TC-73` |
| `Filtros por categoria e região` | `Partição de equivalência` | `categoria inteira positiva ou não; UF válida, minúscula ou inexistente; zona Urbana, Rural ou outra; combinados com status e pesquisa` | `TC-74` |
| `Verificação em duas etapas` | `Tabela de decisão` | `2FA ativo ou não × código correto, incorreto, repetido ou de desafio desconhecido × tentativas até 5 × reenvio antes ou depois de 1 min; ativação com senha correta ou não; modo demonstração` | `TC-75` |
| `Remetente dos e-mails` | `Partição de equivalência` | `MAIL_FROM com endereço, só com o nome ou vazio × conta do SMTP configurada ou não` | `TC-76` |
| `Proteção contra força bruta e cabeçalhos de segurança` | `Valor limite + Transição de estados` | `4, 5 e 6 senhas erradas seguidas; e-mail existente ou não; login certo antes da 5ª falha; antes e depois de 15 min de bloqueio; e-mail em maiúsculas; tentativas por IP até o limite e uma acima; cabeçalhos na API e no Swagger` | `TC-77` |
| `Painel ambiental a partir do Neon` | `Partição de equivalência + Valor limite` | `Gestor, Admin, Cidadão ou sem login; Neon configurado, fora do ar ou sem dados; cache válido ou vencido; chuva de 7 dias e AQI abaixo e acima dos limites` | `TC-78` |
| `Perguntas do painel via MCP` | `Tabela de decisão` | `pergunta válida, ausente, vazia ou com mais de 500 caracteres × chave do modelo configurada ou não × modelo chama tool, responde direto, devolve erro ou fica inacessível × até 10 perguntas por minuto e uma acima` | `TC-79` |
| `Servidor MCP ambiental` | `Partição de equivalência` | `cada tool com parâmetros válidos e inválidos; cidade com acento, desconhecida ou omitida; métrica inexistente` | `TC-80` |

### 4.5 Matriz de rastreabilidade de evidências

*Onde não houver trecho do requisito, a linha é marcada como suposição em vez de virar regra.*

| Caso | HU | CA | Trecho citado | Suposição? (S/N) |
| :---- | :---- | :---- | :---- | :---- |
| `TC-01` | `HU-01` | `CA-1` | `"recebo um access token de curta duração e um refresh token de longa duração"` | `N` |
| `TC-02` | `HU-01` | `CT-02` | `"Status 401; nenhuma sessão criada"` | `N` |
| `TC-03` | `HU-01` | `CA-2` | `"quando envio o refresh token para /auth/refresh, então recebo um novo access token válido"` | `N` |
| `TC-04` | `HU-01` | `CA-3` | `"Dado que meu refresh token foi revogado ou expirou, quando tento renovar, então recebo erro 401"` | `N` |
| `TC-05` | `HU-02` | `CA-2` | `"Dado um refresh token já revogado, quando é usado novamente, então a API retorna 401"` | `N` |
| `TC-06` | `HU-01` | `CT-06` | `"Status 401 com código específico (token_expired)"` | `N` |
| `TC-07` | `HU-02` | `CA-1` | `"meu refresh token é marcado como revogado no banco"` | `N` |
| `TC-08` | `HU-02` | `CT-08` | `"Rejeitado assim que o access token expirar / refresh bloqueado"` | `N` |
| `TC-09` | `HU-02` | `CT-09` | `"Status 401, sem erro 500"` | `N` |
| `TC-10` | `HU-03` | `CA-1` | `"a imagem é armazenada no bucket e associada ao chamado"` | `N` |
| `TC-11` | `HU-03` | `CA-2` | `"Dado um arquivo de tipo não suportado (ex: .exe), quando tento enviar, então recebo erro 422"` | `N` |
| `TC-12` | `HU-03` | `CA-3` | `"Dado um arquivo acima do limite de tamanho, quando tento enviar, então recebo erro 413" (o valor do limite não é definido; usamos os 15 MB configurados no código)` | `S` |
| `TC-13` | `HU-03` | `CT-13` | `"Enviar foto para demand_id inválido → Status 404"` | `N` |
| `TC-14` | `HU-03` | `CT-14` | `"Todas associadas corretamente, sem sobrescrever"` | `N` |
| `TC-15` | `HU-03` | `CT-15` | `"Acesso negado (403/expirado)" (o tempo de expiração da URL não é definido)` | `S` |
| `TC-16` | `HU-04` | `CA-1` | `"o routingRuleService considera a localização para decidir o órgão responsável"` | `N` |
| `TC-17` | `HU-04` | `CT-17` | `"marca como 'localização pendente' ou usa fallback por categoria" (a HU não decide entre as duas opções)` | `S` |
| `TC-18` | `HU-04` | `CA-2` | `"o sistema sinaliza 'fora de área' em vez de rotear erroneamente" (os limites da área de cobertura não são definidos)` | `S` |
| `TC-19` | `HU-04` | `CT-19` | `"Retorna apenas chamados dentro do raio informado"` | `N` |
| `TC-20` | `HU-05` | `CT-20` | `"Token salvo vinculado ao usuário"` | `N` |
| `TC-21` | `HU-05` | `CA-1` | `"quando um gestor altera o status do meu chamado, então recebo uma push notification com o novo status"` | `N` |
| `TC-22` | `HU-05` | `CA-2` | `"o sistema não falha, apenas não envia push"` | `N` |
| `TC-23` | `HU-05` | `CT-23` | `"Requisição principal (mudança de status) não falha; falha de push é apenas logada/enfileirada para retry"` | `N` |
| `TC-24` | `HU-05` | `CT-24` | `"Ambos recebem a notificação"` | `N` |
| `TC-25` | `HU-06` | `CA-1` | `"recebo apenas a primeira página e um cursor/token para a próxima"` | `N` |
| `TC-26` | `HU-06` | `CT-26` | `"Retorna os próximos itens sem duplicar/pular registros"` | `N` |
| `TC-27` | `HU-06` | `CA-2` | `"recebo erro tratado (não 500)"` | `N` |
| `TC-28` | `HU-06` | `CT-28` | `"Resposta mobile não inclui campos desnecessários" (a lista de campos necessários não é definida)` | `S` |
| `TC-29` | `HU-06` | `CT-29` | `"Retorna 304 quando não houve mudança"` | `N` |
| `TC-30` | `HU-07` | `CA-2` | `"Dado um client_uuid novo, quando crio outro chamado, então é tratado como registro independente"` | `N` |
| `TC-31` | `HU-07` | `CA-1` | `"apenas um chamado é criado"` | `N` |
| `TC-32` | `HU-07` | `CT-32` | `"Retorna apenas registros alterados após o timestamp informado"` | `N` |
| `TC-33` | `HU-08` | `CA-1` | `"Dado um cliente chamando /api/v1/demands, quando a rota existe, então responde normalmente"` | `N` |
| `TC-34` | `HU-08` | `CT-34` | `"Redireciona para v1 ou retorna erro claro de rota descontinuada, conforme decisão do time" (decisão ainda não tomada)` | `S` |
| `TC-35` | `HU-08` | `CT-35` | `"retorna sinalização de 'atualização obrigatória' quando aplicável" (a versão mínima não é definida)` | `S` |
| `TC-36` | `HU-09` | `CA-1` | `"Dado uma chamada vinda do app mobile (sem header Origin de navegador), quando processada, então não é bloqueada"` | `N` |
| `TC-37` | `HU-09` | `CT-37` | `"Requisição com Origin da whitelist → Processada normalmente"` | `N` |
| `TC-38` | `HU-09` | `CA-2` | `"Dado uma chamada vinda de um domínio web não autorizado, quando processada, então é bloqueada"` | `N` |
| `TC-39` | `HU-09` | `CT-39` | `"Bloqueado por requireRole, retorna 403"` | `N` |
| `TC-40` | `—` | `—` | `— (cadastro vem do README e do código; não há HU de cadastro)` | `S` |
| `TC-41` | `—` | `—` | `— (senha ≥ 6 e formato de e-mail vêm do código, não de requisito)` | `S` |
| `TC-42` | `—` | `—` | `— (regra de edição/remoção por status vem do README, não das HUs)` | `S` |
| `TC-43` | `—` | `—` | `— (isolamento entre cidadãos não está escrito nas HUs)` | `S` |
| `TC-44` | `HU-04` | `—` | `— (a HU não trata de categoria ou órgão inativo)` | `S` |
| `TC-45` | `HU-04` | `—` | `— (a HU não diz o que acontece com GPS desligado ou sem permissão)` | `S` |
| `TC-46` | `HU-04` | `—` | `"que meu chamado registre automaticamente minha localização" (fluxo completo nas telas)` | `N` |
| `TC-47` | `HU-05` | `—` | `"quando um gestor altera o status do meu chamado" (as regras de status válido e órgão alheio vêm do código)` | `S` |
| `TC-48` | `—` | `—` | `— (resposta 503 com banco fora do ar vem do código)` | `S` |
| `TC-49` | `—` | `—` | `— (recuperação de senha vem do código; não há HU)` | `S` |
| `TC-50` | `—` | `—` | `— (edição do perfil vem do código; não há HU)` | `S` |
| `TC-51` | `—` | `—` | `— (foto de perfil vem do código; não há HU)` | `S` |
| `TC-52` | `—` | `—` | `— (termos de uso vêm do código; não há HU)` | `S` |
| `TC-53` | `HU-05` | `—` | `— (a HU trata só do push; as notificações na tela vêm do código)` | `S` |
| `TC-54` | `HU-09` | `—` | `— (a HU trata do requireRole; a mudança de perfil pelo admin vem do código)` | `S` |
| `TC-55` | `—` | `—` | `— (assistente de IA vem do código e do README do agente; não há HU)` | `S` |
| `TC-56` | `—` | `—` | `— (regras RF-02 e RN-03 citadas nos testes do agente; não estão nas HUs deste plano)` | `S` |
| `TC-57` | `HU-06` | `—` | `— (a HU trata da paginação; pesquisa e filtros vêm do código)` | `S` |
| `TC-58` | `—` | `—` | `— (detalhe e prazo vêm do código; não há HU)` | `S` |
| `TC-59` | `HU-04` | `—` | `— (a HU trata da localização; estado, cidade e zona vêm do código)` | `S` |
| `TC-60` | `HU-03` | `—` | `— (a HU trata do envio; remoção e capa vêm do código)` | `S` |
| `TC-61` | `HU-01` | `—` | `— (a HU não diz o que acontece com usuário inativo)` | `S` |
| `TC-62` | `HU-05` | `—` | `"quando um gestor altera o status do meu chamado" (fila, aceite e comentários vêm do código)` | `S` |
| `TC-63` | `HU-01` | `—` | `— (as telas vêm do código e dos fluxos Maestro)` | `S` |
| `TC-64` | `—` | `—` | `— (cadastro de órgãos vem do código; incluído para cobertura)` | `S` |
| `TC-65` | `HU-04` | `—` | `— (a HU trata do roteamento; as regras de competência vêm do código)` | `S` |
| `TC-66` | `HU-09` | `—` | `— (a HU trata dos perfis; ativação e auditoria vêm do código)` | `S` |
| `TC-67` | `—` | `—` | `"exibição de métricas e indicadores operacionais no painel do gestor" (acompanhamento de 10/11/2026)` | `N` |
| `TC-68` | `—` | `—` | `— (health check vem do código e do CI)` | `S` |
| `TC-69` | `—` | `—` | `— (consultas vêm do código)` | `S` |
| `TC-70` | `HU-06` | `—` | `"erro sem stack trace" (estendido a todos os tipos de erro)` | `S` |
| `TC-71` | `HU-05` | `—` | `— (painel e fila vêm do código)` | `S` |
| `TC-72` | `HU-05` | `—` | `"quando um gestor altera o status do meu chamado" (aceite, comentário e transferência vêm do código)` | `S` |
| `TC-73` | `HU-01` | `—` | `— (validação de entrada vem do código)` | `S` |
| `TC-74` | `HU-06` | `—` | `"Filtros funcionais de demandas por categoria/tipo, região e status integrados à API" (acompanhamento de 10/11/2026)` | `N` |
| `TC-75` | `HU-01` | `—` | `— (a HU trata do login; a verificação em duas etapas vem do código)` | `S` |
| `TC-76` | `—` | `—` | `— (remetente dos e-mails vem do código e da configuração de SMTP)` | `S` |
| `TC-77` | `HU-01` | `—` | `— (a HU trata do login; bloqueio, limite por IP e cabeçalhos vêm da Atividade 4 de Segurança)` | `S` |
| `TC-78` | `—` | `—` | `— (painel ambiental da disciplina de Engenharia de Dados; dados do pipeline no Neon)` | `S` |
| `TC-79` | `—` | `—` | `— (perguntas em linguagem natural sobre o painel, respondidas via MCP)` | `S` |
| `TC-80` | `—` | `—` | `— (servidor MCP com tools somente leitura sobre os dados ambientais)` | `S` |

### 4.6 Casos de teste

Grave a saída íntegra em um arquivo próprio versionado no repositório e referencie aqui.

Arquivo: [`docs/testes-automatizados/ia/saida-rodada-2.md`](ia/saida-rodada-2.md)

Casos consolidados pela squad a partir da segunda rodada, das HUs e dos testes já presentes no repositório (IDs U-xx, A-xx, E-xx e M-xx do `TESTES.md`). O número do TC é o mesmo do CT da HU; TC-40 a TC-48 vêm do projeto e não têm HU. TC-49 a TC-63 foram incluídos depois, a partir de funcionalidades e testes já presentes no repositório. TC-64 a TC-74 foram incluídos em 05/11/2026 para elevar a cobertura do backend acima de 80% (estava em 63% das linhas e 53% dos branches) e para cobrir os filtros e as métricas do acompanhamento de 10/11/2026. TC-75 e TC-76 também foram incluídos em 05/11/2026, quando cada teste automatizado passou a levar o TC no título: a verificação em duas etapas e o remetente dos e-mails já tinham testes (A-190 a A-202, U-86 a U-89), mas nenhum caso no plano.

| ID | HU | CA | Título | Pré-condições | Passos | Resultado esperado | Pós-condições |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| TC-01 | HU-01 | CA-1 | Login válido | Usuário ativo cadastrado | `POST /auth/login` com e-mail e senha corretos | 200; access token curto + refresh token longo | Sessão criada |
| TC-02 | HU-01 | CT-02 | Login inválido | Usuário cadastrado | Login com senha errada; login com e-mail inexistente | 401 com a mesma mensagem nos dois; nenhuma sessão | — |
| TC-03 | HU-01 | CA-2 | Refresh válido | Sessão com refresh válido | `POST /auth/refresh` com o refresh token | 200; novo access token aceito em rota protegida | — |
| TC-04 | HU-01 | CA-3 | Refresh expirado | Refresh token expirado | `POST /auth/refresh` | 401 pedindo novo login | — |
| TC-05 | HU-02 | CA-2 | Refresh reutilizado após logout | Sessão ativa | Logout; usar o refresh token antigo | 401 (token revogado) | — |
| TC-06 | HU-01 | CT-06 | Access token expirado | Access token expirado | Chamar rota protegida | 401 com `code: "token_expired"` | — |
| TC-07 | HU-02 | CA-1 | Logout bem-sucedido | Usuário autenticado | `POST /auth/logout` | 200; token revogado; cookie limpo | Sessão encerrada |
| TC-08 | HU-02 | CT-08 | Uso pós-logout | Duas sessões do mesmo usuário | Logout da sessão 1; chamar `/auth/me` com as duas | Sessão 1 → 401; sessão 2 → 200 | — |
| TC-09 | HU-02 | CT-09 | Logout sem token válido | — | `POST /auth/logout` sem token e com token expirado | 401, nunca 500 | — |
| TC-10 | HU-03 | CA-1 | Upload de imagem válida | Chamado aberto do cidadão | Enviar JPEG de 2 MB | Sucesso; URL retornada e persistida | Foto associada |
| TC-11 | HU-03 | CA-2 | Upload de tipo inválido | Chamado aberto | Enviar `.exe` renomeado como `.jpg` | 422; nada gravado | — |
| TC-12 | HU-03 | CA-3 | Upload acima do limite | Chamado aberto | Enviar arquivo no limite, 1 byte acima e 50 MB | No limite aceita; acima → 413; nada gravado | — |
| TC-13 | HU-03 | CT-13 | Upload em chamado inexistente | Cidadão logado | Enviar foto para id inexistente | 404 | — |
| TC-14 | HU-03 | CT-14 | Upload múltiplo | Chamado aberto | Enviar 3 imagens em sequência | As 3 associadas, sem sobrescrever | 3 fotos no chamado |
| TC-15 | HU-03 | CT-15 | URL assinada expira | Foto armazenada | Gerar URL; acessar após a expiração | 403/expirado | — |
| TC-16 | HU-04 | CA-1 | Coordenadas válidas | Seed com ponto dentro da área | Criar chamado com lat/lng da região | Roteado ao órgão da região | Chamado na fila do órgão |
| TC-17 | HU-04 | CT-17 | Chamado sem coordenadas | Cidadão logado | Criar chamado sem lat/lng | Aceito; fallback por categoria ou “localização pendente” | — |
| TC-18 | HU-04 | CA-2 | Coordenadas fora da área | Seed com ponto fora da área | Criar chamado com lat/lng de outra cidade | Aviso “fora de área”, sem roteamento | — |
| TC-19 | HU-04 | CT-19 | Busca por proximidade | Chamados a distâncias conhecidas | `GET /demands/nearby?lat=&lng=&radius=1000` | Só chamados dentro do raio | — |
| TC-20 | HU-05 | CT-20 | Registro de device token | Usuário logado | Enviar token FCM | Token salvo e vinculado ao usuário | — |
| TC-21 | HU-05 | CA-1 | Notificação disparada | Cidadão com device token; FCM mockado | Gestor muda status para “Em Andamento” | Push enviado aos tokens do dono | — |
| TC-22 | HU-05 | CA-2 | Usuário sem token | Cidadão sem device token | Gestor muda status | 200; log indica push pulado | — |
| TC-23 | HU-05 | CT-23 | FCM fora do ar | Duplo do FCM lançando erro | Gestor muda status | 200; falha logada/enfileirada | Status gravado |
| TC-24 | HU-05 | CT-24 | Múltiplos dispositivos (manual) | Usuário em 2 aparelhos físicos | Gestor muda status | Os dois aparelhos recebem a push | — |
| TC-25 | HU-06 | CA-1 | Primeira página | Mais de 20 chamados | `GET /demands?limit=20` | 20 itens + cursor | — |
| TC-26 | HU-06 | CT-26 | Página seguinte | Cursor da TC-25 | `GET /demands?cursor=<token>` | Próximos itens sem duplicar/pular | — |
| TC-27 | HU-06 | CA-2 | Cursor inválido | — | Enviar cursor corrompido | 400 tratado, sem stack trace | — |
| TC-28 | HU-06 | CT-28 | Payload enxuto | Chamado com relacionamentos | Comparar resposta mobile e admin | Mobile sem relacionamentos completos do Prisma | — |
| TC-29 | HU-06 | CT-29 | Cache condicional | ETag de `/categories` obtido | Repetir com `If-None-Match` | 304 sem mudança | — |
| TC-30 | HU-07 | CA-2 | Criação única | Cidadão logado; categoria ativa | Criar chamado com client_uuid X | 201; protocolo `DEM-AAAAMMDD-XXXX`; status Aberto | Chamado criado |
| TC-31 | HU-07 | CA-1 | Reenvio idempotente | TC-30 executado | Reenviar o mesmo payload com X | Retorna o chamado existente; nenhum duplicado | 1 registro |
| TC-32 | HU-07 | CT-32 | Sincronização incremental | Chamados alterados antes e depois de T | `GET /demands/changes?since=T` | Só os alterados após T | — |
| TC-33 | HU-08 | CA-1 | Acesso à v1 | Cidadão logado | `GET /api/v1/demands` | 200 com o contrato atual | — |
| TC-34 | HU-08 | CT-34 | Rota legada | — | `GET /demands` sem prefixo | Redireciona para v1 ou erro claro | — |
| TC-35 | HU-08 | CT-35 | Versão mínima do app (manual) | App em versão antiga | Chamar endpoint de verificação | Sinaliza “atualização obrigatória” | — |
| TC-36 | HU-09 | CA-1 | Chamada do app mobile | Backend no ar | Requisição sem header Origin | Processada normalmente | — |
| TC-37 | HU-09 | CT-37 | Domínio autorizado | `ALLOWED_ORIGINS` configurado | Requisição com Origin da whitelist | Processada; header `Access-Control-Allow-Origin` presente | — |
| TC-38 | HU-09 | CA-2 | Domínio não autorizado | `ALLOWED_ORIGINS` configurado | Requisição com Origin fora da whitelist | Bloqueada pelo CORS | — |
| TC-39 | HU-09 | CT-39 | Perfil errado | Tokens de Admin, Gestor e Cidadão | Acessar rotas de cada perfil com cada token | Herança Admin ⊃ Gestor ⊃ Cidadão; 403 fora do perfil | — |
| TC-40 | — | — | Cadastro | E-mail não cadastrado | Cadastrar válido; repetir e-mail; cadastrar com perfil Admin | 201 Cidadão; 409; perfil forçado para Cidadão | Usuário gravado |
| TC-41 | — | — | Validação de campos do cadastro | — | Campo ausente; e-mail sem @; senha com 7 e 73 caracteres; senha de 8 caracteres sem uma das 4 classes; senha forte com 8, 9 e 72 caracteres | 400 nos inválidos, com a mensagem da política; 8, 9 e 72 aceitos | Nada gravado nos inválidos |
| TC-42 | — | — | Editar/remover por dono e status | Chamados em cada status | Aplicar a tabela de decisão da 4.4 | Só o dono com status Aberto; gestor remove qualquer; demais 403 | Histórico registrado |
| TC-43 | — | — | Isolamento entre cidadãos | Dois cidadãos; chamado do primeiro | O segundo tenta ver, editar, anexar foto e remover | 403 em todas; chamado do dono intacto | — |
| TC-44 | HU-04 | — | Categoria e órgão ativos | Seed com itens ativos e inativos | Listar categorias; criar chamado em categoria inativa ou com órgão inativo | Só ativas listadas; 400 na inativa; nunca roteia a órgão inativo | — |
| TC-45 | HU-04 | — | GPS desligado ou sem permissão (manual) | Aparelho físico | Negar permissão; desligar GPS; capturar localização | App avisa e permite digitar o endereço | Permissões restauradas |
| TC-46 | HU-04 | — | Fluxo completo nas telas | Emulador, Metro e backend com seed | Nova demanda (GPS, foto) → salvar → pesquisar → editar → excluir | Cada etapa refletida na tela | — |
| TC-47 | HU-05 | — | Gestor muda status | Gestor da COMPESA logado | Status válido; “Finalizado”; id inexistente; chamado de outro órgão | 200; 400; 404; 403 | Status no histórico |
| TC-48 | — | — | Banco indisponível | Backend no ar | Derrubar o PostgreSQL; chamar `/health` e uma rota | 503 com mensagem padrão | Banco restaurado |
| TC-49 | — | — | Recuperação de senha | Cidadão ativo cadastrado | Pedir o código; redefinir com código certo; repetir o código; errar 6 vezes; e-mail inexistente; nova senha com 5 caracteres | Senha trocada e sessões revogadas; código não reutilizável; invalidado após 5 erros; mesma resposta para e-mail inexistente; 400 na senha curta | Senha nova vale |
| TC-50 | — | — | Edição do perfil | Cidadão logado | Alterar nome; alterar e-mail e senha com e sem a senha atual; usar e-mail de outra conta | Nome sem senha atual; e-mail e senha exigem a senha atual (400 sem ela, 401 errada); 409 no e-mail em uso | Perfil atualizado |
| TC-51 | — | — | Foto de perfil | Cidadão logado | Enviar JPEG; enviar não imagem; enviar sem campo; remover | fotourl gravada e a anterior apagada; 422; 400; fotourl nula e arquivo apagado | — |
| TC-52 | — | — | Termos de uso | Conta nova | Login; aceitar versão 1; reenviar versão menor; versões 0, 1,5 e texto | termosversao nula no login; versão e data gravadas; não regride; 400 nas inválidas | Aceite registrado |
| TC-53 | HU-05 | — | Notificações na tela | Cidadão com notificações | Listar; filtrar não lidas; marcar a própria e a de outra pessoa; marcar todas | Mais recente primeiro com total de não lidas; 404 na de outra pessoa; contador zerado | — |
| TC-54 | HU-09 | — | Gestão de perfis pelo admin | Admin, gestor e cidadão cadastrados | Admin lista e busca; promove cidadão; rebaixa gestor; tenta alterar outro admin; tenta promover a Admin; gestor tenta listar | Registro de gestor ou cidadão criado; 403 em admin alheio e para gestor; 400 no perfil Admin; novo perfil vale sem novo login | — |
| TC-55 | — | — | Assistente de IA no backend | Cidadão logado; agente substituído por duplo | Enviar sem token; sem mensagem ou sessionId; com agente no ar; fora do ar; falhando | 401; 400; token repassado e sessão presa ao usuário; 503; 502 | — |
| TC-56 | — | — | Agente de IA | Cliente roteirizado no lugar do modelo | Relatar fiação exposta, esgoto, buraco e texto não reconhecido; coordenadas inválidas; consultar chamados próprios e de outro cidadão | Categoria, órgão e prioridade corretos (emergência é Crítica); Outros Problemas → SEMC; coordenadas inválidas recusadas; cidadão não vê chamado alheio | — |
| TC-57 | HU-06 | — | Pesquisa e filtros | Chamados do cidadão em status variados | Pesquisar por título, endereço, protocolo e categoria; termo inexistente; só espaços; filtrar por status | Encontra sem diferenciar maiúsculas; nada para termo inexistente; espaços ignorados; Removidas só com filtro explícito | — |
| TC-58 | — | — | Detalhe com prazo | Chamado criado | Abrir o detalhe | Dados, região, histórico e prazo (slaDeadline depois da criação) | — |
| TC-59 | HU-04 | — | Região do chamado | Cidadão logado | Criar com UF em minúsculas; UF XX; cidade só com espaços; zona Litoral | UF gravada em maiúsculas; 400 nos inválidos e nada gravado | — |
| TC-60 | HU-03 | — | Remoção de foto | Chamado aberto com duas fotos | Remover a capa; remover foto inexistente | Registro e arquivo apagados; a foto restante vira capa; 404 | Uma foto no chamado |
| TC-61 | HU-01 | — | Login de usuário inativo | Usuário com status Inativo | Login com a senha correta | 403 “Usuário inativo” | — |
| TC-62 | HU-05 | — | Fila, aceite e comentários do gestor | Gestor, admin e cidadão logados | Listar a fila e o filtro “meus”; aceitar; aceitar indicando responsável que não é gestor; comentar vazio e com texto; admin muda status; cidadão acessa | Fila de todos os órgãos; atribuição a quem aceitou; 400 no responsável inválido e no comentário vazio; comentário no histórico; admin permitido; 403 para cidadão | Histórico registrado |
| TC-63 | HU-01 | — | Telas de login, cadastro, sessão e logout (assistido) | Emulador, Metro e backend com seed | Fluxos Maestro M-01 a M-04 | Alerta de credenciais inválidas; cadastro e login pela tela; sessão mantida ao reabrir; logout mantido ao reabrir | — |
| TC-64 | — | — | Órgãos | Admin, gestor e cidadão logados | Listar com e sem filtro; cadastrar completo e sem campos; sigla e nome duplicados; editar; inativar; listar categorias | Lista com SLA e categorias; 201 com auditoria; 400 sem gravar; 409; 404 para inexistente; 403 para gestor no cadastro e cidadão na lista | Órgão e categorias gravados |
| TC-65 | HU-04 | — | Regras de competência | Admin logado; categoria e órgão cadastrados | Criar sem SLA, com SLA e secundário; criar com dados inválidos ou duplicados; listar filtrando; editar parcial; remover | SLA herdado do órgão; 400/404/409 nos inválidos; filtro por órgão principal ou secundário; só os campos enviados mudam | Regra gravada ou removida |
| TC-66 | HU-09 | — | Ciclo de vida dos usuários e auditoria | Admin logado | Desativar; reativar; ativar já ativo; desativar admin ou a si mesmo; criar gestor; e-mail duplicado; consultar auditoria | Status anterior registrado; 409 e 403 nos proibidos; gestor ativo com senha criptografada; 409; auditoria filtrada | Auditoria registrada |
| TC-67 | — | — | Indicadores operacionais a partir do snapshot do pipeline de dados | Gestor logado; snapshot recente, vencido, no formato antigo ou ausente; Redis disponível ou não | Consultar total, distribuição e tempo médio; alterar, criar ou apagar um chamado depois do snapshot; pedir os três indicadores juntos; derrubar o pipeline | Valores e `geradoEm` vindos de `metrics_snapshot`; snapshot reaproveitado enquanto nada muda e regenerado (uma vez só) quando um chamado muda, vence ou falta; percentual com 1 casa e média nula sem concluídos; falha do pipeline mostra o último snapshot válido ou 503; falha do Redis não derruba a rota; cidadão recebe 403 | Snapshot gravado em `metrics_snapshot` e copiado no Redis por 24 h |
| TC-68 | — | — | Health check | — | Consultar /health com banco no ar e fora | 200 ok; 503 degraded; Redis informado | — |
| TC-69 | — | — | Consulta de usuários e categorias | Admin e cidadão logados | Listar usuários; buscar por ID válido, inválido e inexistente; buscar categoria ativa, inativa e com ID texto | Paginação; 400 e 404; categoria inativa como 404 | — |
| TC-70 | HU-06 | — | Tradução de erros | — | Disparar AppError, erros do Prisma, de token, de validação, de e-mail duplicado e de corpo grande | Status HTTP correto para cada tipo, sem stack nem mensagem interna | — |
| TC-71 | HU-05 | — | Painel e fila do gestor | Gestor logado | Abrir o painel; filtrar Atrasados, sem responsável, Todos e status desconhecido; abrir detalhe existente e inexistente; listar equipe | Contagens por status; filtros corretos com paginação; 400; 404; equipe com gestores e admins ativos | — |
| TC-72 | HU-05 | — | Atendimento pelo gestor | Gestor logado; chamado Aberto | Concluir com nota; mudar status sem justificativa; aceitar designando outro gestor; aceitar chamado em andamento; comentar longo; transferir válido e inválido | Nota e evento de conclusão; histórico descritivo; notificação só quando o chamado sai de Aberto; 400/404 sem alterar nada | Histórico e notificação registrados |
| TC-73 | HU-01 | — | Validação de entrada da autenticação | authService substituído por duplo | Enviar cada campo ausente, de tipo errado ou fora do formato; chamar as rotas da conta sem usuário | 400 com a mensagem do campo; 401 sem usuário; dados normalizados antes do serviço | — |
| TC-74 | HU-06 | — | Filtros por categoria e região | Cidadão e gestor logados | Listar combinando status, pesquisa, categoria, UF, cidade e zona; enviar categoria, UF e zona inválidas | Filtros combinados; UF em maiúsculas; 400 sem consultar o banco | — |
| TC-75 | HU-01 | — | Verificação em duas etapas | Usuário com 2FA ativo e outro sem; envio de e-mail substituído por duplo | Login; informar o código certo, repetir o código, errar 5 vezes, usar desafio desconhecido, reenviar antes de 1 min; ativar com senha certa e errada; repetir em modo demonstração | Login sem tokens até o código; código vale uma vez; desafio invalidado após 5 erros; reenvio limitado; ativação exige a senha atual; em demonstração o código vem na resposta | Sessão aberta só após o código |
| TC-76 | — | — | Remetente dos e-mails | — | Resolver o remetente com MAIL_FROM com endereço, só com o nome, vazio e sem conta do SMTP | Endereço mantido; nome combinado com a conta do SMTP; nome padrão; no-reply sem conta | — |
| TC-77 | HU-01 | — | Proteção contra força bruta e cabeçalhos de segurança | Usuário ativo; contadores zerados | Errar a senha 5 vezes e tentar com a senha certa; errar 5 vezes com e-mail inexistente; acertar depois de 4 erros; esperar 15 min; exceder o limite de tentativas por IP; ler os cabeçalhos da API e do `/docs` | 401 até a 4ª falha e 429 a partir da 5ª, mesmo com a senha certa; bloqueio também para e-mail inexistente; login certo zera a contagem; liberado após 15 min; 429 com `Retry-After` acima do limite por IP; HSTS, `nosniff`, `X-Frame-Options` e CSP presentes | Conta bloqueada por 15 min ou IP limitado até o fim da janela |
| TC-78 | — | — | Painel ambiental a partir do Neon | Gestor logado; Neon com dados de clima, qualidade do ar e histórico | Abrir o painel como Gestor, Admin e Cidadão; repetir dentro do cache; derrubar o Neon antes e depois de uma resposta | Resumo por cidade com alertas de chuva e AQI; 403 para Cidadão e 401 sem login; cache reaproveitado; 503 sem configuração, 502 sem dado e último dado conhecido após falha | Nenhuma escrita no Neon |
| TC-79 | — | — | Perguntas do painel via MCP | Gestor logado; chave do modelo configurada | Perguntar algo que exige tool e algo que não exige; enviar pergunta inválida; remover a chave; simular erro e indisponibilidade do modelo; fazer 11 perguntas em um minuto | Resposta com os dados das tools; 400 para pergunta inválida; 503 sem chave ou modelo inacessível; 502 em erro do modelo; 429 na 11ª pergunta | Nenhuma escrita no Neon |
| TC-80 | — | — | Servidor MCP ambiental | Dados ambientais disponíveis | Listar as tools e chamar cada uma com parâmetros válidos e inválidos | Cinco tools somente leitura; rankings, condições, histórico e alertas corretos; erro claro para cidade ou métrica desconhecida | — |

---

## 5\. Seleção para automação

*Cinco medidas por caso, e só então a escolha entre execução manual e automatizada.*

```
execuções até o retorno  =  Ti ÷ (Tm − Ta − Mn/F)
```

- Tm é o tempo de uma execução manual honesta, cronometrada uma vez, não estimada de cabeça.
- Ti é o investimento único; Mn é o que a automação consome por mês só para continuar funcionando.
- F é a frequência realista no horizonte do projeto, não a frequência ideal.
- "Não automatizar" nunca significa "não verificar": o caso continua no plano, com execução manual e responsável.

| ID | Nível | Tm manual/exec | Ti implementar | Ta auto/exec | Mn manut./mês | F exec./mês | Automatizar? |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `TC-01` | `Integração` | `3 min` | `30 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-02` | `Integração` | `4 min` | `30 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-03` | `Integração` | `5 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-04` | `Integração` | `10 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-05` | `Integração` | `5 min` | `40 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-06` | `Integração` | `10 min` | `30 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-07` | `Integração` | `3 min` | `30 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-08` | `Integração` | `6 min` | `40 min` | `2 s` | `5 min` | `30` | `Sim` |
| `TC-09` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-10` | `Integração` | `6 min` | `60 min` | `2 s` | `10 min` | `20` | `Sim` |
| `TC-11` | `Componente` | `5 min` | `30 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-12` | `Integração` | `10 min` | `45 min` | `3 s` | `5 min` | `20` | `Sim` |
| `TC-13` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-14` | `Integração` | `8 min` | `60 min` | `3 s` | `10 min` | `10` | `Sim` |
| `TC-15` | `Integração` | `15 min` | `90 min` | `3 s` | `15 min` | `5` | `Sim` |
| `TC-16` | `Componente` | `10 min` | `60 min` | `1 s` | `10 min` | `15` | `Sim` |
| `TC-17` | `Integração` | `4 min` | `30 min` | `1 s` | `5 min` | `15` | `Sim` |
| `TC-18` | `Componente` | `10 min` | `60 min` | `1 s` | `10 min` | `15` | `Sim` |
| `TC-19` | `Integração` | `15 min` | `90 min` | `2 s` | `15 min` | `5` | `Sim` |
| `TC-20` | `Integração` | `5 min` | `40 min` | `1 s` | `5 min` | `15` | `Sim` |
| `TC-21` | `Integração` | `10 min` | `90 min` | `2 s` | `15 min` | `15` | `Sim` |
| `TC-22` | `Integração` | `8 min` | `45 min` | `1 s` | `5 min` | `15` | `Sim` |
| `TC-23` | `Integração` | `20 min` | `60 min` | `2 s` | `10 min` | `15` | `Sim` |
| `TC-24` | `Sistema` | `15 min` | `240 min` | `60 s` | `40 min` | `2` | `Não, permanece manual` |
| `TC-25` | `Integração` | `5 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-26` | `Integração` | `10 min` | `60 min` | `2 s` | `10 min` | `15` | `Sim` |
| `TC-27` | `Integração` | `5 min` | `30 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-28` | `Integração` | `10 min` | `45 min` | `1 s` | `10 min` | `10` | `Sim` |
| `TC-29` | `Integração` | `5 min` | `45 min` | `1 s` | `5 min` | `5` | `Sim` |
| `TC-30` | `Sistema` | `8 min` | `120 min` | `7 s` | `20 min` | `20` | `Sim` |
| `TC-31` | `Integração` | `8 min` | `60 min` | `2 s` | `10 min` | `15` | `Sim` |
| `TC-32` | `Integração` | `12 min` | `60 min` | `2 s` | `10 min` | `5` | `Sim` |
| `TC-33` | `Integração` | `3 min` | `30 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-34` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `5` | `Sim` |
| `TC-35` | `Sistema` | `5 min` | `120 min` | `2 s` | `15 min` | `2` | `Não, permanece manual` |
| `TC-36` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-37` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-38` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-39` | `Componente` | `20 min` | `40 min` | `1 s` | `5 min` | `30` | `Sim` |
| `TC-40` | `Integração` | `6 min` | `40 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-41` | `Componente` | `10 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-42` | `Componente` | `25 min` | `90 min` | `2 s` | `10 min` | `20` | `Sim` |
| `TC-43` | `Sistema` | `15 min` | `90 min` | `5 s` | `15 min` | `10` | `Sim` |
| `TC-44` | `Integração` | `10 min` | `60 min` | `2 s` | `10 min` | `10` | `Sim` |
| `TC-45` | `Sistema` | `10 min` | `300 min` | `60 s` | `60 min` | `2` | `Não, permanece manual` |
| `TC-46` | `Sistema` | `12 min` | `240 min` | `180 s` | `45 min` | `4` | `Não, permanece manual` |
| `TC-47` | `Integração` | `8 min` | `60 min` | `2 s` | `10 min` | `10` | `Sim` |
| `TC-48` | `Integração` | `20 min` | `180 min` | `5 s` | `30 min` | `4` | `Não, permanece manual` |
| `TC-49` | `Integração` | `8 min` | `60 min` | `2 s` | `5 min` | `15` | `Sim` |
| `TC-50` | `Integração` | `6 min` | `45 min` | `1 s` | `5 min` | `15` | `Sim` |
| `TC-51` | `Integração` | `5 min` | `45 min` | `2 s` | `5 min` | `10` | `Sim` |
| `TC-52` | `Integração` | `4 min` | `30 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-53` | `Integração` | `8 min` | `60 min` | `2 s` | `10 min` | `15` | `Sim` |
| `TC-54` | `Integração` | `10 min` | `60 min` | `2 s` | `10 min` | `10` | `Sim` |
| `TC-55` | `Integração` | `6 min` | `45 min` | `1 s` | `5 min` | `15` | `Sim` |
| `TC-56` | `Componente` | `20 min` | `180 min` | `3 s` | `20 min` | `20` | `Sim` |
| `TC-57` | `Integração` | `6 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-58` | `Sistema` | `5 min` | `40 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-59` | `Integração` | `5 min` | `30 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-60` | `Integração` | `5 min` | `40 min` | `2 s` | `5 min` | `15` | `Sim` |
| `TC-61` | `Integração` | `3 min` | `20 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-62` | `Integração` | `12 min` | `90 min` | `3 s` | `15 min` | `15` | `Sim` |
| `TC-63` | `Sistema` | `15 min` | `240 min` | `120 s` | `40 min` | `4` | `Não, permanece manual` |
| `TC-64` | `Integração` | `15 min` | `60 min` | `2 s` | `5 min` | `10` | `Sim` |
| `TC-65` | `Integração` | `20 min` | `90 min` | `2 s` | `10 min` | `10` | `Sim` |
| `TC-66` | `Integração` | `12 min` | `60 min` | `2 s` | `5 min` | `10` | `Sim` |
| `TC-67` | `Componente` | `15 min` | `60 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-68` | `Integração` | `3 min` | `15 min` | `1 s` | `2 min` | `20` | `Sim` |
| `TC-69` | `Integração` | `5 min` | `30 min` | `1 s` | `5 min` | `10` | `Sim` |
| `TC-70` | `Componente` | `15 min` | `30 min` | `1 s` | `2 min` | `20` | `Sim` |
| `TC-71` | `Integração` | `10 min` | `45 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-72` | `Integração` | `20 min` | `90 min` | `2 s` | `10 min` | `20` | `Sim` |
| `TC-73` | `Componente` | `25 min` | `60 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-74` | `Integração` | `10 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |
| `TC-75` | `Integração` | `15 min` | `60 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-76` | `Componente` | `10 min` | `15 min` | `1 s` | `1 min` | `20` | `Sim` |
| `TC-77` | `Integração` | `15 min` | `60 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-78` | `Integração` | `15 min` | `60 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-79` | `Integração` | `15 min` | `60 min` | `2 s` | `5 min` | `20` | `Sim` |
| `TC-80` | `Unitário` | `10 min` | `45 min` | `1 s` | `5 min` | `20` | `Sim` |

Os onze casos incluídos em 05/11/2026 (TC-64 a TC-74) se pagam em menos de 10 execuções cada (o pior é TC-65: 90 ÷ (20 − 0,03 − 1) ≈ 4,7), dentro das ~12 do horizonte do projeto, porque rodam com o banco mockado em todo push e PR.

Por que os seis `Não`: TC-24, TC-35, TC-45 e TC-46 têm denominador negativo (Mn/F supera o ganho por execução), então nunca se pagam; TC-48 só se paga após ~15 execuções (180 ÷ (20 − 0,08 − 7,5)), acima das ~12 do horizonte do projeto. Todos continuam no plano com execução manual antes de cada release: TC-24 e TC-45 em aparelho físico com gravação de tela, TC-35 e TC-48 com roteiro e print, e TC-46 usando o fluxo Maestro `demand_crud.yaml` como roteiro assistido. TC-63 só se paga após ~80 execuções (240 ÷ (15 − 2 − 10)); mesmo assim, os fluxos Maestro M-01, M-03 e M-04, que ficaram estáveis no emulador do CI, passaram a rodar na pipeline (M-01 e M-03 como smoke em todo PR e os três na regressão diária), sem custo extra de implementação porque já existiam. O M-02 (cadastro pela tela) está em `mobile/e2e/pending/` e continua como roteiro assistido no emulador, assim como o `demand_crud.yaml` do TC-46.

---

## 6\. Backlog de automação

*Entre os casos selecionados para automação, qual vem primeiro.*

> Atividade: ordenar o backlog de automação.

Três fatores a considerar

- Risco: o que acontece se este comportamento quebrar em produção e ninguém perceber?
- Custo: quanto custa implementar e manter este caso automatizado?
- Frequência: quantas vezes este caso será executado no horizonte do projeto?

```
prioridade  =  (Risco × Frequência) ÷ Custo
```

*Escalas de 1 a 3. Heurística de ordenação.*

*Uma linha por caso selecionado para automação.*

Status: `Automatizado` (teste já no repositório) · `Parcial` (existe teste, mas a regra atual difere da HU) · `A fazer` (dá para escrever sobre o código atual) · `Bloqueado` (depende de funcionalidade ainda não implementada). Em empate de prioridade, vem primeiro o maior risco e depois o menor custo.

| Ordem | ID do caso | HU | Nível | Risco | Custo | Frequência | Prioridade | Responsável | Status |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| 1 | `TC-02` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-02, A-03, U-13, E-21)` |
| 2 | `TC-01` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-34, A-01, A-05, U-11, U-37; access token de 15 min e refresh token de 30 dias)` |
| 3 | `TC-06` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-08 retorna 401 com o código token_expired)` |
| 4 | `TC-07` | `HU-02` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-13, U-14, E-12)` |
| 5 | `TC-08` | `HU-02` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-14, A-38, E-25, E-34)` |
| 6 | `TC-11` | `HU-03` | `Componente` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-33, A-25, E-27; conteúdo que não é imagem retorna 422)` |
| 7 | `TC-36` | `HU-09` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-50)` |
| 8 | `TC-38` | `HU-09` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-53)` |
| 9 | `TC-39` | `HU-09` | `Componente` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-01 a U-10, E-15)` |
| 10 | `TC-40` | `—` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-10 a A-12, E-22, E-23)` |
| 11 | `TC-61` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-04)` |
| 12 | `TC-12` | `HU-03` | `Integração` | `3` | `1` | `2` | `(3×2)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-44, A-45; exatamente 15 MB passa pelo parser, 1 byte acima retorna 413 e nada é gravado)` |
| 13 | `TC-09` | `HU-02` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-42, A-43; sem token, expirado, malformado ou já revogado retorna 401, nunca 500)` |
| 14 | `TC-13` | `HU-03` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-46)` |
| 15 | `TC-37` | `HU-09` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-51, A-52)` |
| 16 | `TC-41` | `—` | `Componente` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-56, A-57; senha com 7 ou 73 caracteres ou sem uma das 4 classes recusada, 8, 9 e 72 aceitas)` |
| 17 | `TC-52` | `—` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-105 a A-110, E-28, E-29)` |
| 18 | `TC-57` | `HU-06` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-16 a U-19, A-17, E-05, E-06)` |
| 19 | `TC-58` | `—` | `Sistema` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-18, E-07)` |
| 20 | `TC-10` | `HU-03` | `Integração` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-31, U-32, E-09; fotos no armazenamento local do backend, já que o bucket está fora do escopo)` |
| 21 | `TC-27` | `HU-06` | `Integração` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-54, A-55; resposta 500 sem stack nem mensagem interna fora de desenvolvimento)` |
| 22 | `TC-30` | `HU-07` | `Sistema` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (E-03; protocolo DEM-AAAAMMDD-XXXX e status Aberto, já que o client_uuid está fora do escopo)` |
| 23 | `TC-42` | `—` | `Componente` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-21 a U-30, A-22, A-23, E-08, E-11, E-18)` |
| 24 | `TC-43` | `—` | `Sistema` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-19, E-24)` |
| 25 | `TC-62` | `HU-05` | `Integração` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-60 a A-66: fila, aceite, comentários e admin; E-14)` |
| 26 | `TC-17` | `HU-04` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-47; aceito e roteado pela categoria)` |
| 27 | `TC-28` | `HU-06` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-20, A-49; sem relacionamentos completos, só a primeira foto como capa)` |
| 28 | `TC-47` | `HU-05` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-28 a A-33, E-16, E-17, E-19)` |
| 29 | `TC-50` | `—` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-90 a A-97)` |
| 30 | `TC-55` | `—` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-74 a A-78)` |
| 31 | `TC-59` | `HU-04` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-43, A-58, E-03)` |
| 32 | `TC-60` | `HU-03` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-34, U-45, A-59, E-09)` |
| 33 | `TC-03` | `HU-01` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-35, E-33)` |
| 34 | `TC-04` | `HU-01` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-36; 1 s antes do vencimento aceita, 1 s depois retorna 401)` |
| 35 | `TC-05` | `HU-02` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-37, E-34)` |
| 36 | `TC-16` | `HU-04` | `Componente` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-47, E-13, E-14; roteamento pela categoria, já que a área de cobertura está fora do escopo)` |
| 37 | `TC-22` | `HU-05` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-46; sem token registrado o push não é chamado e o fluxo segue)` |
| 38 | `TC-23` | `HU-05` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-48; provedor fora do ar só gera log e não interrompe a mudança de status)` |
| 39 | `TC-44` | `HU-04` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-21, A-27, A-48; órgão inativo nunca recebe o chamado)` |
| 40 | `TC-49` | `—` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-85 a A-89, E-32, U-42)` |
| 41 | `TC-54` | `HU-09` | `Integração` | `3` | `2` | `2` | `(3×2)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-67 a A-73)` |
| 42 | `TC-56` | `—` | `Componente` | `3` | `3` | `3` | `(3×3)÷3 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (ai-agent/tests, seção 3.5 do TESTES.md: 26 testes com cliente roteirizado em todo push e PR; 10 testes ao vivo contra o Gemini na regressão diária)` |
| 43 | `TC-25` | `HU-06` | `Integração` | `2` | `2` | `3` | `(2×3)÷2 = 3,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-20, A-16; paginação por página e limite, já que o cursor está fora do escopo)` |
| 44 | `TC-20` | `HU-05` | `Integração` | `2` | `2` | `2` | `(2×2)÷2 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-50, E-31; registro do token Expo Push e recusa de formato inválido)` |
| 45 | `TC-21` | `HU-05` | `Integração` | `2` | `2` | `2` | `(2×2)÷2 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-47 com duplo do Expo Push; E-17b e E-19 pela rota real do gestor)` |
| 46 | `TC-53` | `HU-05` | `Integração` | `2` | `2` | `2` | `(2×2)÷2 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-79 a A-84, E-17b, E-19)` |
| 47 | `TC-51` | `—` | `Integração` | `1` | `1` | `2` | `(1×2)÷1 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-98 a A-104, E-30)` |
| 48 | `TC-14` | `HU-03` | `Integração` | `2` | `2` | `1` | `(2×1)÷2 = 1,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-36, E-09; até 5 fotos por chamado, na ordem de envio e sem sobrescrever)` |
| 49 | `TC-73` | `HU-01` | `Componente` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-51 a U-64)` |
| 50 | `TC-65` | `HU-04` | `Integração` | `3` | `1` | `2` | `(3×2)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-134 a A-149)` |
| 51 | `TC-66` | `HU-09` | `Integração` | `3` | `1` | `2` | `(3×2)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-150 a A-159)` |
| 52 | `TC-67` | `—` | `Componente` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-65 a U-80, U-95 a U-98, A-160 a A-164, A-209)` |
| 53 | `TC-68` | `—` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-165, A-166)` |
| 54 | `TC-70` | `HU-06` | `Componente` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-81 a U-85)` |
| 55 | `TC-71` | `HU-05` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-174 a A-180)` |
| 56 | `TC-74` | `HU-06` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-111 a A-114)` |
| 57 | `TC-72` | `HU-05` | `Integração` | `3` | `2` | `3` | `(3×3)÷2 = 4,5` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-181 a A-189)` |
| 58 | `TC-64` | `—` | `Integração` | `2` | `1` | `2` | `(2×2)÷1 = 4,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-115 a A-133; revelou o defeito da validação de órgão, seção 5 do TESTES.md)` |
| 59 | `TC-69` | `—` | `Integração` | `1` | `1` | `2` | `(1×2)÷1 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-167 a A-173)` |
| 60 | `TC-75` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-190 a A-199, U-54, U-56, U-57)` |
| 61 | `TC-76` | `—` | `Componente` | `1` | `1` | `2` | `(1×2)÷1 = 2,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (U-86 a U-89)` |
| 62 | `TC-77` | `HU-01` | `Integração` | `3` | `1` | `3` | `(3×3)÷1 = 9,0` | `Victor Simas Azevedo de Almeida` | `Automatizado (A-203 a A-208)` |
| 63 | `TC-78` | `—` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Engenharia de Dados` | `Automatizado (A-210 a A-219)` |
| 64 | `TC-79` | `—` | `Integração` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Engenharia de Dados` | `Automatizado (A-220 a A-232)` |
| 65 | `TC-80` | `—` | `Unitário` | `2` | `1` | `3` | `(2×3)÷1 = 6,0` | `Engenharia de Dados` | `Automatizado (U-99 a U-108)` |

A linha 62 foi incluída em 09/11/2026, junto com a implementação do bloqueio de login, do limite por IP e dos cabeçalhos de segurança especificados na Atividade 4 de Segurança.

As linhas 49 a 61 foram incluídas em 05/11/2026 depois que o backlog original já estava todo automatizado; estão ordenadas entre si pela mesma regra e não alteram a ordem das 48 anteriores. Com elas, a cobertura do backend passou de 63% para 93% das linhas e de 53% para 83% dos branches.

Verificação

- [x] O primeiro item é de risco alto, custo baixo e frequência alta (TC-02: risco 3, custo 1, frequência 3).

### 6.1 Removidos por estar fora do escopo

*Casos que estavam no backlog, mas dependem de funcionalidades que o projeto decidiu não implementar no prazo. Continuam descritos nas seções 4 e 5 para manter a rastreabilidade; não serão automatizados nem executados manualmente.*

| ID do caso | HU | Status anterior | Motivo da remoção |
| :---- | :---- | :---- | :---- |
| `TC-31` | `HU-07` | `Bloqueado (sem client_uuid)` | Criação idempotente com `client_uuid` não foi implementada; o app não tem modo offline com reenvio de chamados. |
| `TC-32` | `HU-07` | `Bloqueado (sem /demands/changes)` | A sincronização incremental (`/demands/changes`) não faz parte do produto entregue: o modo offline do app é só leitura (cache local das demandas consultadas). |
| `TC-19` | `HU-04` | `Bloqueado (sem /demands/nearby)` | A busca por proximidade (`/demands/nearby`) não faz parte dos fluxos do cidadão nem do gestor. |
| `TC-29` | `HU-06` | `Bloqueado (sem ETag)` | Cache condicional com ETag é otimização de rede; não protege nenhum fluxo principal no prazo do projeto. |
| `TC-15` | `HU-03` | `Bloqueado (sem bucket)` | As fotos ficam no armazenamento local do backend; o bucket com URL assinada está fora do escopo (seção 1). |
| `TC-18` | `HU-04` | `Bloqueado (sem área de cobertura)` | A área de cobertura dos órgãos não foi implementada; o roteamento é feito pela categoria (TC-16). |
| `TC-26` | `HU-06` | `Bloqueado (sem cursor)` | A paginação por cursor não foi implementada; a listagem pagina por página e limite (TC-25). |
| `TC-33` | `HU-08` | `Bloqueado (rotas sem /api/v1)` | O versionamento das rotas em `/api/v1` não foi implementado; só existe uma versão do app em uso. |
| `TC-34` | `HU-08` | `Bloqueado (decisão do time pendente)` | Depende do versionamento em `/api/v1` (TC-33), que ficou fora do escopo. |
