# Avaliação Final - Grupo G6

O G6 entregou o **Fiscalize**, app mobile React Native/Expo para o cidadão registrar e acompanhar problemas urbanos (buracos, postes apagados, vazamentos etc.) e para gestores públicos atenderem essas ocorrências. O projeto tem backend próprio em Express + Prisma + PostgreSQL, com Swagger, Redis opcional, notificações por Expo Push e e-mail, métricas com cache e agente de IA. A avaliação foi feita sobre o estado remoto mais recente, `origin/main` (commit `deae8af`, 30/11/2026). O HEAD local `main` (`b91d0b4`, 06/11/2026) está defasado e não contém as entregas de 13/11 a 27/11.

## Membros

- ARTHUR BORBA LINS
- BRUNO FELIPE DE CASTILHO GOMES REGO
- FELIPE CISNEIROS AGOSTINHO
- MICHELANGELO MORAIS DO REGO
- PAULO HENRIQUE ALVES DE BARROS PEREIRA
- THYALLES ARAUJO CAMPOS
- VICTOR SIMAS AZEVEDO DE ALMEIDA
- BRUNO DORNELAS COSTA CIRO DA PENHA
- RAMOM DE OLIVEIRA AGUIAR
- ARTHUR RODRIGUES DE ANDRADE LIMA

## Tabela de Avaliação (Total: 4,0 pontos)

| Item | Acompanhamento | Máx | Nota | Evidência / Observações |
|---|---|---|---|---|
| 1. Estado global com useContext ou Zustand | 06/11 | 0,25 | 0,25 | `mobile/src/stores/demandStore.ts` (Zustand, `create<DemandState>`), `mobile/src/contexts/AuthContext.tsx` (`createContext`, `useAuth`). |
| 2. Integração com backend: signup, login/logout e perfis Cidadão e Gestor | 06/11 | 0,25 | 0,25 | `mobile/src/services/authService.ts` (`/auth/register`, `/auth/login`, `/auth/login/2fa`, `/auth/logout`). Perfis em `mobile/app/(app)/_layout.tsx` (`isCitizen`, `isStaff`) e `backend/src/middlewares/requireRole.ts`. Há também 2FA e recuperação de senha. |
| 3. Persistência de sessão, sessionToken/JWT e proteção de rotas | 06/11 | 0,25 | 0,25 | Token em `expo-secure-store` (`AuthContext.tsx`, `TOKEN_KEY`). `mobile/src/services/api.ts`: interceptor com `Authorization: Bearer` e renovação com refresh token em single-flight. Guards com `Stack.Protected` em `mobile/app/_layout.tsx`. Backend: `backend/src/middlewares/authMiddleware.ts` (valida JWT, checa status do usuário, perfil lido do banco). |
| 4. CRUD de demandas integrado à API REST real | 06/11 | 0,25 | 0,25 | `mobile/src/services/demandService.ts` (`/demands` GET, POST, PUT, DELETE, fotos). Backend `backend/src/services/demandService.ts` usa `prisma.chamado`. Nenhum mock encontrado no mobile. |
| 5. Notificações com Expo Notifications no fluxo da demanda | 13/11 | 0,25 | 0,25 | Token Expo em `mobile/src/services/pushService.ts` (`getExpoPushTokenAsync`, registro em `/auth/me/push-token`). Toque abre a demanda em `mobile/src/hooks/usePushNotifications.ts`. Backend `backend/src/services/notificationService.ts` (`notifyDemandUpdate`, envio ao `exp.host`, limpeza de tokens inválidos). Disparado em `backend/src/controllers/gestorController.ts` (aceitar, status, comentar, transferir) e em `backend/src/services/demandService.ts`. Entrega no aparelho não verificada. |
| 6. Segurança (SEG) e Dados (métricas no painel do gestor) | 13/11 | 0,25 | 0,25 | Controle de acesso com `requireRole` e `authenticate` em `backend/src/routes/gestorRoutes.ts` e `metricsRoutes.ts`. Métricas em `backend/src/services/metricsService.ts` (total, categoria, tempo médio) com cache Redis. Painel em `mobile/src/components/MetricsPanel.tsx` ("Total de demandas", "Tempo médio de atendimento", "Distribuição por categoria"). ETL em `backend/src/etl/`. |
| 7. Filtros por categoria/tipo, região e status integrados à API | 13/11 | 0,25 | 0,25 | Mobile: `mobile/src/viewmodels/useDemandFilters.ts` (categoria, UF, cidade, zona) e `mobile/src/components/DemandFilterBar.tsx`. Backend: `backend/src/utils/demandFilters.ts` (`parseDemandListFilters`, `demandFilterWhere`) e filtro de status em `backend/src/controllers/gestorController.ts`. |
| 8. Configuração do EAS e primeiro build (APK/IPA) | 13/11 | 0,25 | 0,25 | `mobile/eas.json` (perfil `preview`, APK, canal). `mobile/app.json` (`projectId` 8610ecb4...). Script `build:apk` em `mobile/package.json`. Workflow `.github/workflows/mobile-release.yml`. APK presente em `pi/APKs/G6_fiscalize-v2.1.3-preview.apk`, release v2.1.3 citada no GitHub. |
| 9. Atualizações OTA com expo-updates | 20/11 | 0,25 | 0,25 | `expo-updates` ~58.0.22 em `mobile/package.json`. `mobile/app.json` (`runtimeVersion`, `updates.url` em u.expo.dev). Canais em `mobile/eas.json`. Script `update:preview`. Workflow `.github/workflows/mobile-update.yml`. Não há chamada explícita à API `Updates` no código, então a configuração é o que se pode verificar. |
| 10. Modo offline básico e cache local (AsyncStorage) | 20/11 | 0,25 | 0,25 | `mobile/src/services/offlineCache.ts` (AsyncStorage, sem TTL; `clear()` chamado no logout em `AuthContext.tsx`). `mobile/src/stores/demandStore.ts` (cache de listas e detalhes; sem conexão devolve o cache com `fromCache`). `mobile/src/stores/connectivityStore.ts` (NetInfo). `mobile/src/components/OfflineBanner.tsx`. Sessão continua no SecureStore. |
| 11. Loading, validação de formulários e tratamento de erros da API | 20/11 | 0,25 | 0,25 | Loading em viewmodels (`useDemandListViewModel.ts`, `useManagementDashboardViewModel.ts`). Validação em `mobile/src/models/Validation.ts` (e-mail, campos vazios), `mobile/src/models/PasswordPolicy.ts` e no `submit` de `mobile/src/viewmodels/useDemandFormViewModel.ts`. Erros via `getApiErrorMessage` em `mobile/src/services/api.ts`, com mensagem específica para falha de rede. |
| 12. Organização arquitetural (rotas, componentes, serviços, stores, tipagens) | 20/11 | 0,25 | 0,25 | Separação clara: `mobile/app/` (rotas que só apontam para as views), `src/views/`, `src/viewmodels/`, `src/models/`, `src/services/`, `src/stores/`, `src/components/ui/`. README documenta o MVVM. Há alguma repetição de lógica de busca/paginação entre `useDemandListViewModel.ts` e `useManagementDashboardViewModel.ts`, sem prejuízo grave. |
| 13. Refinamento de UX/UI com GlueStack UI e/ou NativeWind | 27/11 | 0,25 | 0,125 | Pacotes instalados (`@gluestack-ui/core`, `nativewind`, `tailwindcss`). Uso real é mínimo: `className=` só aparece em `mobile/src/components/ui/Callout.tsx` e `CountBadge.tsx`, que usam apenas `tva` de `@gluestack-ui/utils`. As telas usam StyleSheet e o tema próprio (`mobile/src/theme/`). Parcial. |
| 14. Fluxo end-to-end (cadastro/login, demanda com foto e GPS, filtros, status pelo gestor, notificação) | 27/11 | 0,25 | 0,25 | Cada etapa tem código: `mobile/src/viewmodels/useDemandFormViewModel.ts` (GPS via `expo-location`, fotos via `expo-camera` e `expo-image-picker`), `useManagedTicketViewModel.ts` (status), backend `gestorController.ts` (notificação). Testes em `e2e/cidadao-ocorrencia.spec.ts` e `e2e/gestor-atendimento.spec.ts` (Playwright, API) e `mobile/e2e/demand_crud.yaml` (Maestro). Não foram executados. |
| 15. Build final empacotado (APK/IPA) gerado e executável | 27/11 | 0,25 | 0,25 | APK em `pi/APKs/G6_fiscalize-v2.1.3-preview.apk` (125 MB, ZIP válido, com `classes.dex`, `AndroidManifest.xml` e `assets/index.android.bundle`). O bundle contém strings do cache offline e o host público `fiscalize.topsix.com.br`, o que indica build contra o backend publicado. Configuração de build e README presentes. Instalação e execução não verificadas. O nome do arquivo usa `G6_` e não `G6-`. |
| 16. Repositório documentado: README, endpoints, vídeo | 27/11 | 0,25 | 0,125 | `README.md` cobre execução, variáveis (`.env.example`, `mobile/.env.example`) e banco (`DATABASE_URL`). Swagger em `backend/src/config/swagger.ts` e `https://fiscalize.topsix.com.br/docs` (página com título "API — Plataforma de Demandas Urbanas | Swagger", conteúdo não confirmado). Vídeo: o link do Google Drive no README retorna HTTP 401 (acesso restrito). Sem vídeo acessível, parcial. |
| **TOTAL** | | **4,00** | **3,75** | 14 itens em 0,25 e 2 itens em 0,125. |

## Pontos Positivos

- `mobile/src/services/api.ts`: renovação de token com single-flight (`refreshInFlight`), reuso do refresh token e logout forçado quando a sessão expira.
- `backend/src/services/demandService.ts` e `backend/src/controllers/gestorController.ts`: cada mudança de status invalida o cache de métricas e dispara a notificação ao cidadão.
- `mobile/src/stores/demandStore.ts` e `mobile/src/services/offlineCache.ts`: cache offline que só serve para leitura e é apagado no logout, com indicação de dados desatualizados na tela. Falta TTL no cache, o que fica como melhoria.
- `backend/src/utils/demandFilters.ts`: filtros validados no servidor (UF, zona, categoria) com mensagens de erro claras.
- `backend/src/middlewares/rateLimit.ts` e `backend/src/utils/attemptStore.ts`: limite de tentativas nas rotas de autenticação, com Redis opcional.

## Pontos de Melhoria / Pendências

- **Vídeo demonstrativo inacessível**: o link em `README.md` (seção "Vídeo demonstrativo") retorna 401. Torná-lo público ou substituí-lo por um link de YouTube/Drive com acesso aberto.
- **UI com GlueStack/NativeWind mínimo**: só `mobile/src/components/ui/Callout.tsx` e `CountBadge.tsx` usam as bibliotecas. Migrar pelo menos as telas principais (`mobile/src/views/DemandListView.tsx`, `DemandFormView.tsx`) ou remover a dependência não usada.
- **Revogação de token em memória**: `backend/src/services/authService.ts` (linha 15, `const tokenBlocklist = new Set<string>()`) perde os logouts ao reiniciar o servidor e não funciona com mais de uma instância. Mover para Redis ou para o banco.
- **Limite de tentativas sem Redis**: `backend/src/utils/attemptStore.ts` usa `Map` em memória quando o Redis não está disponível. Documentar isso como limitação.
- **Release e APK**: a release v2.1.3 cita o APK, mas os assets não aparecem na página consultada. Anexar o APK à release ou confirmar o artefato.
- **Repositório local defasado**: o HEAD `main` local está em 06/11, e o trabalho de 13/11 a 27/11 está só em `origin/main`. Garantir que a branch `main` do submódulo (e o ponteiro do repositório raiz) apontem para `origin/main`.
- **Nome do APK**: `G6_fiscalize-v2.1.3-preview.apk` difere do padrão `G6-*.apk` pedido nos critérios. Pequeno, mas conferir.
- **Testes E2E não rodados**: a evidência do fluxo completo está nos specs de `e2e/` e em `mobile/e2e/`, mas não há comprovação de execução (ex.: relatório de CI verde).

## Itens não verificados

- **Entrega de push**: o código de registro e envio existe, mas a notificação chegando ao aparelho não foi testada.
- **Cache offline em uso**: o comportamento sem conexão (cache servindo a lista, banner) não foi exercido.
- **Vídeo**: não foi possível assistir (401).
- **Assets da release v2.1.3**: não confirmados na página do GitHub.
- **Build EAS e OTA**: a configuração existe, mas não há como confirmar, só pela leitura, que builds e atualizações OTA foram publicados no EAS.
- **Execução dos testes E2E e unitários**: não executados (somente leitura).
