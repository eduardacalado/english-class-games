# 10 • Migração gradual para Next.js

## Linha de base

A revisão de referência é `2c5fca0`. O Express entrega a entrada do aluno em `/` e a entrada da professora em `/professora`. Cadastro, cenas e seleção de turma são estados da interface. O cookie `english_class_session` usa HttpOnly, SameSite=Strict, Path=/ e validade de sete dias. Secure é configurável para HTTPS.

| Grupo | Contrato observado |
|---|---|
| Sessão e cadastro | GET /session. POST /login/teacher, /login/student, /logout e /register/student. Login e saída respondem 204, cadastro 201, ausência de sessão 401 e lotação 409. |
| Progresso | POST /student/advance, /student/interview e /student/ampert/choice. Respostas JSON de progresso e conflitos 409. |
| Estações | GET /student/:station e POST open, leave, choice e submit sob a estação. A sessão e o distrito delimitam acesso. |
| Administração | GET e POST /admin/classes, GET e DELETE /admin/classes/:id, GET dashboard e estação, POST revisão da tentativa. Gabaritos restritos à professora. |
| Transporte | JSON com limite de 8 KiB, cookie de sessão e Cache-Control: no-store nas respostas das rotas. |

Na referência passaram 25 testes Node, `npm run build`, `git diff --check` e `CHROME_NO_SANDBOX=1 npm run test:visual`. O ensaio portado passou com `CHROME_BIN=/usr/bin/google-chrome npm run test:e2e`. Ele cobre artes, fundos em viewport estreita e larga, foco, aprovação escrita, escolhas de Ampert, retomada e entrevista. O Jest substituiu o executor Node a pedido da usuária. As sete suítes migradas passaram com 25 testes.

## Fronteiras do servidor e contratos

A composição do Express foi isolada para a transição. Autenticação, matrícula, autorização da estação e revisão ganharam casos de uso com dependências explícitas. O Jest cobre essas responsabilidades e verifica a direção das dependências. Os contratos públicos passaram a declarar seus próprios tipos, sem importar as telas ou o conteúdo de apresentação.

Antes da virada, a suíte ampliada passou inicialmente com 27 testes no Express e 26 no Next. Na última rodada de convivência, passaram 32 testes no modo Express e 31 no modo Next. A verificação específica do Vite era exclusiva do primeiro modo, e o teste da mensagem de porta ocupada ainda usava o executável anterior nessa rodada. O teste passou a iniciar o Next no código final. Os processos usaram bancos temporários separados.

## App Router e navegação

As rotas `/`, `/cadastro`, `/jogo`, `/professora` e `/professora/turmas/:turmaId` foram verificadas em produção com a API Express por loopback. O ensaio passou com recarga, Voltar e Avançar, abertura direta da turma, autenticação no endereço solicitado, turma inexistente, foco por teclado e sessão vencida. Os traces dos diagnósticos durante a adaptação estão em `/tmp/hgc-next-traces/`. As correções ajustaram o seletor do distrito, a expectativa da cena salva do Distrito 7 e a espera pelo formulário antes do teste de foco.

## API Next.js

Os grupos de sessão e cadastro, progresso, estações e administração passam pelo adaptador HTTP de mesmo domínio do App Router. A suíte HTTP usa requisições reais e verifica permissões, status, cookies, cabeçalhos, exclusão, revisão e gabarito, além de persistência após reinício. O Next responde com JSON e `Cache-Control: no-store` também para corpo inválido ou acima de 8 KiB, mantendo os códigos HTTP do Express nesses casos.


| Grupo | Persistência exercitada pelo contrato HTTP |
|---|---|
| Sessão e cadastro | Turma, perfis, códigos individuais e sessões em um novo processo. |
| Progresso | Cena salva, escolhas de Ampert e posição da entrevista. |
| Estações | Tentativas, devoluções, aprovações e bônus. |
| Administração | Painel, histórico e exclusão de turma com invalidação das sessões. |

## Virada e recuperação

Com o servidor parado, o SQLite gerou `data/pre-next-20261209-133647.sqlite`. A verificação `integrity_check` retornou `ok`. Em uma cópia, o Express e o Next devolveram as mesmas turmas e painéis. Uma turma gravada pelo Next apareceu após iniciar novamente o Express na mesma cópia. O arquivo de uso da aula ficou fora do ensaio.

O Playwright passou com a API do Next, incluindo o ensaio com professora e três alunos, devolução e reenvio, aprovações escrita e oral, bônus, saída, reinício e retomada. Foram removidos Express, Vite, o encaminhamento temporário e o script visual anterior. O desenvolvimento foi verificado por `npm run dev`, com resposta da página e da API pela mesma origem.

Se houver regressão, use a revisão de referência depois de validar uma cópia do banco atual com o servidor anterior. Restaure o backup apenas quando precisar recuperar dados.

O aceite em celular físico via HTTPS do ngrok foi confirmado após o commit.

## Verificação final

| Comando | Resultado |
|---|---|
| `npm test` | 33 testes passaram em 11 suítes Jest, incluindo o diagnóstico de porta ocupada no Next. |
| `npm run build` | Build de produção com as cinco rotas e a API compiladas. |
| `npm run typecheck` | Passou. |
| `CHROME_BIN=/usr/bin/google-chrome npm run test:e2e` | Dois cenários passaram no Chromium. |
| `npm ci --no-audit --no-fund` e `npm run build` | Passaram em cópia limpa com Node 20.19.2 e sem `.env` da aula. |
| `git diff --check` | Passou. |
| `npm audit --omit=dev` | Zero apontamentos em produção. A auditoria completa sinalizou 18 ocorrências moderadas na árvore de dependências de desenvolvimento do Jest. |


## Ensaio HTTPS após o commit

O commit `2b3eb65` passou no hook com 33 testes Jest e build de produção. O ngrok encaminhou o Next para um banco temporário com dados fictícios. Pelo túnel HTTPS, a verificação confirmou as cinco rotas, cookies `Secure` e a persistência da cena pela API. Em Chromium com viewport móvel, o aluno entrou por código e recuperou a cena com a imagem do distrito após recarregar. A professora entrou por link direto e recuperou a turma após recarregar.

A usuária confirmou o aceite no celular físico depois de receber os acessos de teste. O túnel temporário foi encerrado após a confirmação.
