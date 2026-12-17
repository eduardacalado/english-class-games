# Retomada do projeto

Retomar em: etapas/13-the-final-battle.md
Estado: The Final Battle implementada com turnos multiplayer, habilidade do Distrito 9, eliminação e vitória.
Última evidência: build de produção, 109 testes Jest em 19 suítes e seis cenários Playwright aprovados no Chrome, incluindo três sessões e quatro resoluções da batalha final.
Próxima ação concreta: validar uma partida completa em dois ou três celulares físicos na rede usada em aula.

| Etapa | Estado |
|---|---|
| 01 Inventário | Concluída |
| 02 Base e sessão | Concluída |
| 03 Ficha e sala | Concluída |
| 04 Espada de ponta a ponta | Concluída |
| 05 Machado e tridente | Concluída |
| 06 Ampert e saída | Concluída |
| 07 Painel e correções | Concluída |
| 08 Artes e mobile | Concluída |
| 09 Entrega de aula | Aceite no celular físico via ngrok confirmado na etapa 10. |
| 10 Migração para Next.js | Concluída. |
| 11 The Arena e The First Night | Concluídas. |
| 12 The Next Day | Combate e retomada implementados. |
| 13 The Final Battle | Implementada e validada em testes automatizados e navegador. |

## Ajustes da Arena

- A sala de espera em `/jogo/arena` foi redesenhada a partir da referência visual. Reutiliza o HUD dourado e os controles existentes e exibe a nova arte da Cornucópia ao pôr do sol durante a espera, a contagem e a seleção das mochilas. A implementação e o prompt da arte estão na [etapa 11](etapas/11-arena.md#sala-de-espera). No checkout de trabalho, passaram o build, os 102 testes Jest e o cenário Playwright da Arena. As capturas em 1672 × 941 e 320 × 640 foram inspecionadas no Chrome.
- O HUD destaca perdas e ganhos de Life no inventário, na fuga, na Primeira Noite e no combate. O menu usa o gráfico de atributos e deixa de listar as cenas visitadas enquanto o aluno está na Arena. O Distrito 9 recebe uma bomba em forma de girassol em qualquer uma das três mochilas.
- O painel exibe Life desde a sala da Arena. Ao confirmar **Reiniciar Arena** na ficha de um aluno, o servidor limpa o progresso da Arena em uma transação da turma e devolve os participantes à sala de espera. O histórico de fases anteriores é preservado.
- O build de produção, os 100 testes Jest e o cenário Playwright da Arena passaram na cópia isolada dos ajustes. O cenário confirmou o gráfico, os efeitos de Life e o reset simultâneo em três sessões no Chrome. No checkout com as mudanças locais adicionais do combate, passaram 102 testes Jest. O aceite em celulares físicos na rede da aula continua pendente.

## The Next Day

- `/jogo/arena/next-day` liga a Primeira Noite à introdução, à revelação, ao combate e aos finais. A navegação de vitória retorna ao encerramento existente. A arte e os prompts estão descritos na [etapa 12](etapas/12-the-next-day.md).
- As regras de rodada ficam em `src/server/domain/next-day.mjs`. `src/server/application/next-day.mjs` usa a transação imediata da Arena para salvar respostas, prazos absolutos, dano e resultado no SQLite. As perguntas vêm de `english-review.json`.
- A tela da luta em `BattleField` mostra as duas vidas no topo, a mochila no cabeçalho, o painel à esquerda e o MUTT à direita no desktop. No celular, a arte fica abaixo das perguntas. A composição dos Pink Birds inclui a nova variação em voo.
- O fim de uma rodada exibe o efeito de impacto no alvo confirmado pela resposta do servidor. A recarga de um resultado salvo não repete o efeito. A preferência por movimento reduzido mantém o destaque e o indicador de perda.
- Os testes unitários e HTTP cobrem sorteio, danos, expiração, retomada após reinício, vitória e limpeza de progresso. O Playwright cobre vitória, derrota, expiração real do cronômetro e retomada no navegador. As capturas em 1440 × 900 e 360 × 800 foram inspecionadas, incluindo a posição da mochila em relação às alternativas no celular. O projeto está sem script de lint.

## The Final Battle

- `/jogo/arena/final-battle` inicia quando os sobreviventes concluem The Next Day. O estado compartilhado da turma fica em `arena_rounds.final_battle`, com ordem estável, perguntas, respostas, prazo absoluto, habilidade consumida, vidas, eliminações e vencedor. A continuidade não restaura vidas.
- `src/server/domain/final-battle.mjs` contém regras de turno e combate. A aplicação valida respostas e bombas dentro de transações SQLite imediatas. Três acertos causam um dano; a bomba do Distrito 9 acrescenta três perguntas sem reiniciar a pergunta nem o prazo atual. Os participantes eliminados continuam como espectadores.
- A tela reutiliza HUD, mochila, perguntas, corações, avatares e molduras existentes. A tela da professora apresenta Life na fase final. O layout móvel mantém a mochila no fluxo para não cobrir as respostas.
- `npm test` passou em 109 testes e 19 suítes; `npm run typecheck` e `npm run build` passaram. `npm run test:e2e` passou nos seis cenários Playwright. O cenário da batalha sincroniza três navegadores e verificou 360 × 800, 390 × 844, 1366 × 768 e 1920 × 1080. As capturas foram inspecionadas no Chrome. Não há script de lint configurado.
- O teste em celulares físicos e a rede de aula permanece pendente.

## Redesign do cadastro e dos quizzes

- A abertura e o resultado de Patrocínio em `/jogo/sponsorship/introducao` e `/jogo/sponsorship/resultado` reaproveitam a arte da sala de treino, o HUD compacto e a moldura dourada. A abertura mostra instruções antes do quiz ou um atalho para a cena atual ao ser revisitada. O placar destaca a nota e as três métricas retornadas pelo servidor. O build, os 102 testes Jest e os cinco cenários Playwright passaram. As duas telas foram verificadas no Chrome em 360 × 800 e 1672 × 941.
- `/cadastro` usa a moldura compartilhada `StudentEntryFrame`, com a arte da entrada, campos em Tailwind e seleção nativa de distrito. As rotas `/jogo/sponsorship` e `/jogo/arena/night` compartilham `GameQuiz`, com opções identificadas por letras, progresso de sete e cinco etapas e HUD dourado. O cronômetro permanece no quiz de Patrocínio. A abertura da mochila e a navegação do menu continuam usando o HUD existente.
- O fundo da Primeira Noite e o brasão da entrada foram reaproveitados. O ImageGen gerou `src/assets/sponsorship-quiz-background.webp` (1672 × 941, cerca de 88 kB) para o quiz de Patrocínio.
- `npm test` executou o build e passou em 93 testes. Os cinco cenários Playwright passaram no Chrome com SQLite temporário. Foram capturados os três layouts em desktop e celular, com verificação do cadastro, do cronômetro, dos segmentos, da mochila e da retomada. O aceite em aparelho físico na rede de aula continua pendente.

<details>
<summary>Prompt da arte de Patrocínio</summary>

Crie apenas uma arte panorâmica 16:9 para o fundo de um quiz em um jogo escolar de ficção. Sala de treinamento futurista, sóbria e escura, arquitetura de concreto e aço azul-marinho, piso polido com reflexos, névoa cinematográfica sutil e feixes frios vindos de grandes janelas no alto. Na metade direita aparecem dois painéis verticais escuros inteiros, cada painel com o contorno vermelho rosado de um manequim de treino abstrato e alguns círculos concêntricos discretos. Ambos os painéis devem caber no quadro, aproximadamente a 64% e 85% da largura. A metade esquerda deve ser escura, com arquitetura contínua, reservada para sobreposição posterior de uma interface feita em HTML. Acabamento fotorealista de cenário de cinema. Sem pessoas, armas, textos, marca-d'água, brasão, moldura ou interface.

</details>

## Redesign do acesso inicial do aluno

- A rota `/` usa Tailwind CSS. O arquivo `StudentAccess/student-access.css` concentra os efeitos decorativos da moldura, dos botões e do fundo. A tela mantém a entrada por código, o cadastro e o acesso da professora. O Playwright conferiu o carregamento das artes, a ordem do teclado, o feedback de código inválido e a visibilidade das ações em 360 × 640.
- O ImageGen gerou a paisagem `public/student-access/valley.webp` (1672 × 941) e o brasão transparente `public/student-access/crest.webp` (360 × 360). As capturas foram inspecionadas em desktop e celular.
- O build de produção, os 93 testes Jest e os cinco cenários Playwright passaram. O aceite na rede da aula continua pendente.

<details>
<summary>Prompts das artes da entrada</summary>

- **Paisagem.** Criar apenas uma arte de fundo panorâmica 16:9 para um portal escolar de fantasia, inspirada na paisagem da referência anexada. Pintura cinematográfica realista de um vale de montanhas e floresta de pinheiros ao pôr do sol, céu dramático vermelho e âmbar, névoa escura à esquerda, árvores em silhueta nas extremidades e uma cidadela art déco monumental dourada no terço direito, junto a um lago com reflexos verticais dourados. Cidade visível à direita de um cartão que será composto via HTML depois. Atmosfera sóbria e luxuosa, com algumas brasas discretas no primeiro plano. Preencher a imagem de ponta a ponta com a paisagem contínua. Sem cartão, sem moldura, sem emblemática de interface, sem UI, sem texto, sem logotipo.
- **Brasão.** Brasão original isolado sobre fundo transparente para uma interface art déco. Uma ave dourada tridimensional em voo, vista em três quartos e voltada para a esquerda, com uma asa aberta apontando para cima à direita e as garras vazias, cruzando um aro circular de bronze polido. Silhueta legível, acabamento metálico esculpido em relevo detalhado de alta qualidade, luz frontal dourada, proporções compactas para um ícone de 110 px. Composição quadrada com margem curta, nada além da ave e do aro. Sem flechas, sem texto, sem logotipos e sem fundo.

</details>

## Redesign do painel da professora

- As rotas `/professora` e `/professora/turmas/[turmaId]` usam Tailwind v4 com o tema da Capital em `src/app/(teacher)/teacher.css`. O painel reúne a navegação de turmas, a Arena, as revisões e as fichas com atributos segmentados e histórico. Os códigos começam ocultos e podem ser revelados ou copiados.
- As artes geradas com ImageGen estão em `public/teacher/arena-banner.webp` (1920 × 640) e `public/teacher/capital.webp` (540 × 1080).
- `npm test` executou o build de produção e passou em 15 suítes e 93 testes. Os quatro cenários de `e2e/classroom.spec.mjs` passaram no Chrome com SQLite temporário. O cenário do painel conferiu as larguras de 1536, 820, 390 e 360 px, e as capturas de desktop e celular foram inspecionadas. O aceite em celulares físicos na rede da aula permanece pendente.

<details>
<summary>Prompts das artes</summary>

- **Banner.** Ultra wide cinematic Art Deco dashboard background only, pitch dark forested mountain valley at dusk, orange storm light on right, a prominent original abstract bronze soaring bird sculpture framed by a gold circle and lit from below with sparks on rightmost third, image kept very dark and low contrast on the left for interface text. Dark gold, near-black, premium film matte painting. No text, no UI, no letters, no logos. 5:1 composition intended for wide cropping.
- **Capital.** Vertical cinematic matte painting for a slim sidebar background, monumental fictional dark Art Deco capital tower, richly lit bronze spires and symmetrical stepped stone facades, dark burgundy banners, wet forecourt in foreground reflecting warm evening lighting. Tower fills the middle, dark empty upper margin and lower fade into near black. No text, no UI, no readable marks. Portrait composition.

</details>

## The First Night

- As rotas `arena/result`, `arena/night` e `arena/complete` ligam o resultado da Cornucópia à noite e ao encerramento. O layout do aluno usa `_components/GameHud/` para os corações e o painel da mochila. A arte enviada está em `src/assets/first-night-background.webp`. O painel da professora exibe o nome das novas cenas.
- `src/server/domain/first-night.mjs` resolve os seis desfechos. A aplicação e a persistência da Arena registram a origem do dano, a escolha, as perguntas e o resultado por aluno. Os contratos, a sessão e o painel da professora recebem os efeitos salvos. Resultados antigos sem o registro de dano passam pela transição neutra.
- `tests/unit/first-night.test.mjs`, `tests/unit/arena.test.mjs` e `tests/integration/session-http.test.mjs` cobrem as tabelas, os limites de vida, a separação por aluno e a retomada após reinício. `e2e/classroom.spec.mjs` cobre a transição segura, os dois ferimentos, a abertura da mochila na terceira pergunta e a revisita do resultado. O cenário também confirma a chegada ao inventário quando a sessão avança antes da consulta da sala da Arena. As capturas de decisão, pergunta, mochila e resultado foram inspecionadas nas duas resoluções. O projeto está sem script de lint.

## The Arena

- A composição da Arena em `src/app/(student)/jogo/arena/` liga a sala, a contagem, a escolha de mochila, o inventário e o quiz ao resultado do Patrocínio. O layout do jogo mostra Life e os atributos vigentes no menu. O painel da turma mostra a presença e permite que a professora inicie a rodada.
- O servidor da Arena em `src/server/application/arena.mjs` e a persistência em `src/server/infrastructure/arena-store.mjs` guardam a rodada, as reservas e o quiz. O fundo da Arena já existia. A imagem da mochila enviada foi adicionada em `src/assets/arena-backpack.png`.
- `npm test` executou o build e passou em 14 suítes e 70 testes. O teste HTTP cobriu turmas de dois e três alunos, disputa pela mesma mochila, retomada após reinício, gabarito privado e resultados de 7/10 e 8/10. O Playwright passou nos três cenários com Chrome. O novo cenário cobriu a professora, três sessões de aluno, artes, teclado, toque e Life em uma janela de 320 × 640.

## Conferência das telas após a atualização da master

- `src/app/(student)/jogo/mentor/page.tsx` remove o ponto que aparecia antes do rótulo do distrito do mentor. A conferência das rotas do aluno e da professora confirmou a organização do patch anterior no App Router.
- `e2e/classroom.spec.mjs` verifica o texto e o foco no mentor, além do carregamento da arte atual nas três telas de patrocínio.
- Em cópia temporária, passaram o build de produção do `npm test`, os 63 testes Jest e os dois cenários Playwright com Chrome. A próxima etapa prevista é a Arena.

## Organização das pastas do App Router

- `src/app/` reúne as rotas. Os componentes exclusivos ficam em `_components/` da rota ou do grupo que os usa. `src/components/`, `src/hooks/` e `src/styles/` guardam o que é compartilhado. As rotas públicas e os estilos existentes foram preservados.
- `src/http/` reúne os contratos e as chamadas do navegador. `src/server/` mantém domínio, casos de uso, transporte e SQLite. O alias `@/` aponta para `src/` e o teste de arquitetura verifica os imports entre as camadas.

- A reorganização passou em `npm test` (33 testes), no build de produção, em `npm run typecheck`, nos dois cenários do Playwright com Chromium e em `git diff --check`.

## Quiz de patrocínio

- A regra de tempo foi ajustada: cada pergunta tem 15 segundos. Cada resposta aceita renova o prazo, e o bônus de velocidade usa a média do tempo restante nas sete respostas.
- Verificações desta correção: `npm test` passou com Node 20.19.2, incluindo build de produção e 13 suítes/60 testes Jest; `git diff --check` passou. Os dois cenários Playwright da implementação anterior passaram antes desta correção do prazo.
- O aceite anterior cobriu prazo, retomada, resposta repetida, resultado e leitura após o quiz.

## Limpeza das fases pelo painel da professora

- **Limpar fases** no cartão do aluno apaga escolhas de Ampert, entrevista, tentativas de estação, resultado de patrocínio e histórico de cenas; conserva nome, código, turma e distrito, e reposiciona a sessão ativa na Abertura.
- A rota `DELETE /api/admin/classes/:id/participants/:participantId/progress` exige sessão de professora e limita a limpeza ao aluno daquela turma. A confirmação avisa que o aluno poderá começar novamente.
- `npm test` passou com build de produção, 13 suítes e 62 testes. Os dois cenários Playwright passaram; o cenário visual foi executado isoladamente depois de ajustar seu limite de tempo para incluir os sete cronômetros individuais. `git diff --check` passou.
- O aluno indicado foi localizado no banco ativo na tela de resultado de Sponsorship. A tentativa e a recompensa foram removidas em transação, e a cena atual foi alterada para `sponsorship-intro`; a matrícula, o distrito e as etapas anteriores foram preservados.

## Reabrir última fase

- O botão do cartão do aluno escolhe a fase pela última atividade persistida: Patrocínio, Entrevista ou Treinamento. A confirmação explica quais respostas são removidas, e a sessão do aluno retorna ao início da fase. A reabertura do treinamento mantém a tentativa anterior no histórico.
- `POST /api/admin/classes/:id/participants/:participantId/reopen-latest-phase` exige sessão da professora e valida que o aluno pertence à turma. O painel recebe a fase elegível junto ao progresso e não oferece a ação quando não há atividade que possa ser reaberta.
- A conclusão da entrevista leva à apresentação de Sponsorship. A apresentação, o quiz e o resultado usam a imagem fornecida pela usuária como fundo. O relógio é iniciado pelo botão **Start quiz**.
- Depois da apresentação, o aluno inicia uma tentativa com sete perguntas sorteadas do banco privado de 70 questões. Cada pergunta tem seu próprio prazo de 15 segundos, renovado após uma resposta. O servidor conserva as perguntas, respostas, tempos de resposta e resultado no SQLite.
- O resultado aplica acertos e bônus de velocidade, com nota de 1 a 12 e patrocínio de 0 a 2. A ficha e o painel mostram o atributo após a fase. As rotas do quiz e do resultado usam a mesma regra de retomada e leitura do histórico.
- O controle **Reabrir última fase** foi ampliado para identificar a última etapa concluída ou iniciada entre Treinamento, Entrevista e Sponsorship. O servidor remove os dados da fase selecionada e as cenas visitadas posteriores, preservando inscrição, distrito e progresso anterior; tentativas de treinamento permanecem no histórico.
- Verificações desta alteração: `npm test` passou com 13 suítes e 63 testes; `npm run build` passou; o cenário visual Playwright passou isoladamente; `git diff --check` passou. Os testes de integração também cobriram reabrir as três fases em sequência e autorização da professora.
- A fase Sponsorship usa agora a imagem anexada do centro de treinamento. A imagem anterior do monumento foi preservada em `src/assets/arena-background.png` para uso na futura fase da arena.
- A nova arte foi incluída no build como `sponsorship-background.517ed366.png`, e o servidor local a entregou com status 200. `git diff --check` passou.

## Composição das cenas do jogo

- Os arquivos `page.tsx` de abertura, distrito, ficha, mentor, treino, convite, pausas e entrevista agora contêm a marcação e as ações de cada cena. A rota dinâmica de estação mantém as duas composições, jogável e de leitura, no mesmo `page.tsx`. O hook e os estilos da estação ficam junto da rota.
- `GameScene` fornece a moldura compartilhada. Controles, diálogos e gráficos continuam como blocos visuais. O teste de arquitetura verifica a presença de marcação nas rotas e permite somente os blocos visuais e as funções locais previstos para cada página.
- `npm test` passou com 50 testes e build de produção no pretest. Os dois cenários Playwright passaram no mesmo build, e `git diff --check` passou.

## Rotas das cenas e leitura do histórico

- `src/app/(student)/jogo/` contém as rotas das etapas e o layout compartilhado. `/jogo` resolve a cena salva, e o menu lista cenas visitadas. Os controles de jogada só aparecem na cena atual. Uma URL de etapa futura volta à rota salva.
- `src/server/infrastructure/scene-history.mjs` registra cada cena visitada na transação que muda o progresso e recupera, em bancos antigos, as cenas dedutíveis da posição e dos dados salvos. `GET /api/student/journey` entrega o histórico do próprio aluno e os dados de leitura sem expor o gabarito.
- A revisita deixa o progresso intacto. Respostas enviadas continuam no SQLite. Um rascunho de exercício é mantido enquanto o aluno alterna cenas na mesma aba.
- O build de produção, `npm test --ignore-scripts` contra esse build (50 testes), `CHROME_BIN=/usr/bin/google-chrome npx playwright test` (dois cenários) e `git diff --check` passaram. O navegador cobriu Voltar e recarga em cena visitada, bloqueio de rota futura, preservação do rascunho, leitura da estação e entrevista, e histórico após reinício.
- A primeira rodada identificou uma consulta ainda aberta durante a migração SQLite e tempos insuficientes nas suítes longas. A migração passou a ler os registros antes de gravar, e os limites dos testes foram ajustados. Os traces das primeiras execuções estão em `/tmp/hgc-next-traces/`.

## Composição das páginas

- Os cinco arquivos `page.tsx` compõem as telas de acesso, cadastro, jogo, lista de turmas e detalhe da turma. A sessão do aluno é tratada por `useStudentRoute`, e a moldura da professora é compartilhada por `TeacherShell`.
- O teste de arquitetura cobre a composição de cada rota. Os formulários, as cenas, a lista, o painel e o diálogo de exclusão continuam como componentes.
- `npm test` passou com 38 testes e build de produção. Os dois cenários Playwright passaram nesse build, e `git diff --check` passou.

## Migração para Next.js

- `app/` contém as cinco rotas do App Router e a entrada da API. `src/screens/` contém as telas de aluno e professora. `server/application/` concentra os casos de uso, `server/transport/` adapta as respostas HTTP e a persistência continua no SQLite.
- `npm test` passou com 33 testes em 11 suítes Jest. `npm run build`, `npm run typecheck`, `git diff --check` e os dois cenários de `npm run test:e2e` passaram. Uma cópia limpa passou em `npm ci --no-audit --no-fund` e `npm run build`. O modo de desenvolvimento respondeu à página e à API.
- O backup `data/pre-next-20261209-133647.sqlite` passou na verificação de integridade. O Express e o Next abriram a mesma cópia, e o Express reconheceu a turma gravada pelo Next na cópia.
- O checklist, as falhas de adaptação e o ponto de recuperação estão em `etapas/10-migracao-next.md`.

## Organização das telas

- `src/main.tsx` usa as entradas em `src/pages/student/` e `src/pages/teacher/`. O fluxo do aluno organiza acesso, inscrição e cenas em pastas próprias. O fluxo da professora separa o login, a lista de turmas e o painel. O `README.md` aponta para os novos caminhos.
- `npm test` passou (25/25). `npm run test:visual` passou com o build de produção e verificou também a retomada da ficha após recarregar e o foco no título da cena do mentor.
- O próximo aceite continua sendo abrir as duas entradas em celular físico pela URL HTTPS do ngrok no ambiente da aula.

## Tema e escala das artes

- `src/components/ui/` e `src/app/theme.css` integram componentes no padrão shadcn/ui, Tailwind e o diálogo Radix. A interface usa vinho, ouro e azul sobre fundo preto nas telas sem arte. Entradas, cadastro, lista de turmas, painel e controles do aluno usam o tema.
- `src/app/story.module.css` usa limites fluidos para retratos e ilustrações. Preserva os fundos da sala e da entrevista e o recorte da recompensa do Distrito 9.
- `npm test` passou (24/24). `npm run test:visual` passou com build de produção e `git diff --check` passou. O Chrome mediu o crescimento do retrato entre 1440 × 900 e 1920 × 1080 e verificou o painel nas quatro dimensões, a retomada da entrevista e o retorno de foco após fechar a confirmação de exclusão.
- A suíte HTTP cobre isolamento de sessões, revisão, bônus e retomada após reinício. O ensaio visual alternou sessões na mesma janela. A próxima verificação em ambiente de aula é o aceite em celular físico por HTTPS.

## Checkpoint da última sessão

- `README.md` documenta a instalação, o modo de aula, a porta efetiva do ngrok, a criação e retomada de turmas e um exemplo de nova cena ligado ao fluxo real. `.env.example` deixa a senha da professora em branco para configuração local.
- `server/index.mjs` informa o endereço e a causa quando a inicialização falha. `test/session-http.test.mjs` reproduz uma porta ocupada e verifica o diagnóstico e o código de saída. `npm test` passou (18/18), `npm run build` passou e `git diff --check` passou.
- Ensaiei o build servido por `npm start` com configuração e SQLite temporários. A porta padrão estava ocupada neste ambiente e o ensaio usou a porta local 32817. As duas entradas, os arquivos estáticos, as artes e a API responderam pela mesma origem. Conferi os arquivos de texto do build para URLs fixas de loopback, nomes de configuração privada e a senha aleatória do ensaio. As requisições para `.env`, banco SQLite e código-fonte retornaram 404.
- No Chrome headless, usei quatro contextos isolados, com painel em 1280 × 720 e alunos em 360 × 740. Conferi os três perfis, fichas, mentores, códigos e artes. Sthefanie teve as sete respostas do Tridente devolvidas e preservadas, reenviou e recebeu aprovação escrita (+1 Camouflage). Kethelem recebeu aprovação oral no Machado (+1 Combat). Wagner fugiu na Espada e manteve o Combate. Os três confirmaram a saída com duas estações pendentes.
- Depois do reinício, a professora retomou a turma com os mesmos códigos e histórico. Os três alunos recuperaram atributos e cenas. Sthefanie ficou na pausa e as escolhas de Ampert permaneceram Accept para Kethelem e Decline para Wagner.
- Validação de ambiente pendente em celular físico e túnel ngrok real. O ensaio foi local por HTTP e nenhum túnel foi aberto. Na primeira aula, conferir a entrada HTTPS da professora, o acesso e a arte em um celular físico e a persistência da sessão após recarga. O teste de teclado na etapa 08 foi feito em viewport emulada.
- Pendências editoriais: associar as variantes de possessivos das pp. 30–31 ao convite, definir consequências de Accept e Decline e escrever a continuação da pausa de Sthefanie. Os botões de texto da sala substituem os ícones independentes da p. 12, conforme o inventário.

## Estações por distrito

- `server/progression.mjs`, `server/index.mjs`, `src/StudentStory.tsx` e `src/ClassDashboard.tsx` aplicam a regra de `REGRAS.md`: Tridente para Distrito 4, Espada para Distrito 9 e Machado para Distrito 7. O servidor responde 403 a solicitações de aluno às outras estações. A saída considera apenas a estação designada.
- `server/db.mjs` reposiciona na sala os alunos de turmas antigas que estavam em uma estação de outro distrito. As tentativas ficam no histórico da professora, e os bônus já concedidos continuam na ficha. As tentativas de outras estações ficam disponíveis para consulta no histórico.
- `test/progression.test.mjs` e `test/session-http.test.mjs` cobrem os três perfis, o bloqueio em todos os endpoints de estação, a saída direta após concluir a atividade e a retomada de uma turma antiga com histórico e bônus. `npm test` passou (20/20), `npm run build` passou e `git diff --check` passou.
- No Chrome, cada perfil viu apenas o seu botão, a confirmação listou apenas a atividade designada e Cancel voltou à sala. Os três seguiram direto pelo Next depois de concluir. O ensaio repetiu revisão, saídas e retomada local. O próximo aceite continua sendo a validação em celular físico pelo túnel HTTPS da etapa 09.

## Cadastro de alunos na turma

- `server/db.mjs`, `server/index.mjs`, `server/progression.mjs` e `server/stations.mjs` criam turmas vazias com código de inscrição. O primeiro acesso grava nome e perfil do distrito escolhido e gera um código individual. O limite continua em três alunos por turma, e mais de um pode escolher o mesmo distrito. A migração preserva códigos, perfis, progresso e histórico das turmas antigas.
- `src/main.tsx`, `src/ClassDashboard.tsx` e `src/story.css` incluem o formulário em inglês e mostram no painel em português o código de inscrição e o código individual. O fluxo está documentado em `README.md` e `plano-jogo/REGRAS.md`.
- `test/class-store.test.mjs`, `test/session-http.test.mjs` e `test/sword.test.mjs` exercitam inscrições, turmas isoladas, limite de vagas, distritos, migração e retomada após reinício. `npm test` passou (20/20), `npm run build` passou e `git diff --check` passou.
- No Chrome, três alunos fictícios se inscreveram em sessões separadas, receberam o fluxo do distrito escolhido, e seus códigos individuais apareceram no painel. Após reiniciar, os três saíram da sessão e entraram novamente com esses códigos para recuperar a cena e os atributos. A próxima verificação continua sendo celular físico via túnel HTTPS no ambiente da aula.

## Exclusão de turmas

- `src/main.tsx` e `src/api.ts` adicionam a opção Excluir turma à turma aberta, com confirmação pelo nome e escolha de cancelar. O fluxo está descrito no `README.md`.
- `server/index.mjs` reserva a ação à professora. `server/db.mjs` remove turma, cadastros, códigos, sessões, escolhas e tentativas na mesma transação. IDs de turmas excluídas ficam indisponíveis para novos cadastros.
- `test/class-store.test.mjs` verifica reversão integral em caso de falha. `test/session-http.test.mjs` verifica permissões, invalidação de códigos e sessões, isolamento e persistência após reinício. `npm test` passou (22/22), `npm run build` passou e `git diff --check` passou.
- No Chrome com banco temporário, Cancelar preservou a turma e a aluna inscrita. A confirmação removeu essa turma do painel e o acesso da aluna, e outra turma pôde ser retomada após recarregar. O próximo aceite continua sendo celular físico via túnel HTTPS no ambiente da aula.

## Sala de treinamento e gráfico

- `src/StudentStory.tsx`, `src/main.tsx` e `server/index.mjs` ligam o único botão Next da sala ao início da estação do distrito. Depois do resultado, Next segue para a saída. A API exige a conclusão da estação para sair. O fluxo está documentado em `plano-jogo/REGRAS.md`.
- `src/story.css` usa a arte da sala como fundo em toda a cena. O gráfico compartilhado da ficha e da sala usa barras vermelhas para 1 ponto, amarelas para 2 e verdes para 3 ou mais, com valores em texto. A sala mostra os bônus vigentes.
- `test/session-http.test.mjs` verifica a abertura dos três encontros, a restrição por distrito, o bloqueio da saída antes do resultado e a retomada das pausas. `npm test` passou (22/22), `npm run build` passou e `git diff --check` passou.
- No Chrome em 360 × 740, validei o único botão Next, as três cores, o fundo em modo cover, a ausência de rolagem horizontal e a atualização de Camouflage e Combat após revisão. O ensaio concluiu as três saídas e retomou após reiniciar. O próximo aceite continua sendo celular físico via túnel HTTPS.

## Sala em tela inteira

- `index.html`, `src/main.tsx` e `src/story.css` estendem a sala a toda a viewport, preservam espaço para recortes da tela e usam duas colunas em paisagem baixa. A interface do aluno omite Sign out e Teacher access. A professora continua usando /professora.
- No Chrome, a sala preencheu 320 × 640, 640 × 320 e 1280 × 720, com Next visível sem rolagem em todos os tamanhos. O ensaio também percorreu as três estações e a retomada após reinício. O build e `git diff --check` passaram.
- `npm test` no checkout passou 21 de 22 testes. O teste do índice encontrou o PNG local `referencias/assets/tributos-distrito-9.png` sem entrada no índice. A imagem foi preservada, e os 22 testes passaram em cópia temporária sem esse PNG. O próximo aceite da sala continua sendo celular físico via túnel HTTPS.

## Layout responsivo em toda a aplicação

- `src/main.tsx` e `src/story.css` removem o limite de largura da aplicação, usam a altura visível como mínimo e estendem as cenas do aluno até as bordas. O conteúdo mais longo pode rolar verticalmente.
- `src/ClassDashboard.tsx` e `src/story.css` colocam revisão e progresso lado a lado em telas largas e empilham as seções em telas estreitas.
- No Chrome, verifiquei entrada, cadastro, abertura, distrito, ficha, mentor, sala, encontro, exercício, resultado, pausas e painel em larguras de celular e desktop, com viewports de 320 × 640, 640 × 320 e 1440 × 900. Não houve rolagem horizontal. O ensaio concluiu os fluxos dos três distritos e a retomada após reinício. `npm run build` e `git diff --check` passaram.
- Os 22 testes passaram em cópia temporária. No checkout, o teste do índice segue apontando o PNG local `referencias/assets/tributos-distrito-9.png`, preservado sem alterações. O próximo aceite de ambiente continua sendo celular físico via túnel HTTPS.

## Refatoração estrutural

- `src/pages/`, `src/components/`, `src/api/`, `src/content/`, `src/assets/` e `shared/` organizam as entradas, a apresentação, os hooks, os contratos e os dados compartilhados. `server/index.mjs` monta as rotas extraídas, os serviços de aplicação e os adaptadores SQLite. `tests/` reúne as suítes e inclui um teste unitário para a saída da sala e a transição concorrente. `README.md` e `AGENTS.md` descrevem os caminhos e as convenções atuais.
- Na linha de base, os 22 testes passaram no checkout. Após a refatoração, `npm test` passou com 23 testes, `npm run build` passou e `git diff --check` passou. Os testes HTTP cobriram os três distritos, revisão, bônus e retomada após reinício.
- Em ensaio com `npm start` e SQLite temporário, o Chrome renderizou as entradas em 320 × 640, 640 × 320 e 1440 × 900. As artes, o build e a API responderam na mesma origem. Configuração privada, banco e código-fonte retornaram 404.
- O aceite completo no Chrome usou quatro sessões isoladas e conferiu responsividade, três perfis, devolução e reenvio de sete respostas, aprovação escrita, aprovação oral, fuga sem bônus, três saídas e retomada após reinício. A próxima ação da etapa 09 é a verificação em celular físico por HTTPS.

## Fundo da sala e regressão visual

- `src/StudentStory.tsx` renderiza a imagem da sala como uma camada própria. `src/story.css` estende a arte a toda a cena e reduz a opacidade do degradê aplicado sobre ela para ficar visível atrás do texto. A ausência da imagem relatada no dispositivo não foi reproduzida no Chrome local com a versão anterior.
- `scripts/visual-smoke.mjs`, `package.json` e `README.md` adicionam e documentam `npm run test:visual`. O teste verifica as artes da abertura, distrito, ficha, mentora, encontro e resultado do Distrito 4 e compara capturas com o fundo da sala visível e oculto em 320 × 640 e 1440 × 900.
- `test/visual-references.test.mjs` continua validando todos os links do índice e do inventário. PNGs locais que não estão no índice de imagens extraídas do PDF podem coexistir com as referências catalogadas. O arquivo local `tributos-distrito-9.png` foi preservado.
- `npm test` passou (22/22), `npm run test:visual` passou com build de produção e `git diff --check` passou. O próximo aceite de ambiente continua sendo verificar a arte em celular físico pelo túnel HTTPS.

## Fundo durante as estações

- `src/StudentStory.tsx` e `src/story.css` compartilham a imagem da sala entre a sala de treino e todas as telas das estações. Um degradê mantém o contraste atrás do formulário.
- `scripts/visual-smoke.mjs` compara capturas com o fundo visível e oculto no formulário do Tridente em 320 × 640 e 1440 × 900 e verifica a tela após enviar. O teste conclui a aprovação escrita e confirma a arte do resultado. `README.md` registra a cobertura ampliada.
- `npm test` passou (22/22), o build passou, a versão ampliada do teste visual passou no build de produção e `git diff --check` passou. Também inspecionei a captura do formulário em desktop. O próximo aceite em ambiente de aula continua sendo celular físico via túnel HTTPS.


## Recompensa do Distrito 9

- `src/components/student/StudentStory/index.tsx` exibe `referencias/assets/tributos-distrito-9.png` e a mensagem de recompensa na pausa após aceitar o convite de Ampert com o Distrito 9. A cena usa a escolha persistida. `plano-jogo/ROTEIRO.md` registra esse desfecho.
- `scripts/visual-smoke.mjs` cobre aceite, recusa, recarga e carregamento da arte pela mesma origem em viewport de 320 × 640. Os seletores de cena usam o atributo `data-scene` e os de layout reconhecem os CSS Modules.
- `npm test` passou (23/23), o build passou e o teste visual passou no Chrome com o build de produção. O próximo aceite de ambiente segue sendo o ensaio em celular físico via HTTPS.

## Menu lateral do aluno

- `src/pages/StudentPage/index.tsx` e `src/app/story.module.css` adicionam o menu lateral com **Sign out**. `src/app/useSession.ts` indica quando o logout está em andamento. O README descreve o fluxo.
- `tests/integration/session-http.test.mjs` cobre saída e novo login com retomada. `scripts/visual-smoke.mjs` verifica abertura do menu por teclado, permanência no login após recarga e retorno à cena salva pelo código individual.
- `npm test` passou (23/23), o build passou, o teste visual passou no Chrome em 320 × 640 e `git diff --check` passou. O aceite de ambiente em celular físico via HTTPS continua pendente.

## Acesso da professora pelo login

- `src/pages/StudentPage/index.tsx` e `src/app/story.module.css` adicionam **Teacher access** à tela de login. O link leva a `/professora`. O README documenta a entrada.
- `scripts/visual-smoke.mjs` verifica o formulário de senha após clicar em **Teacher access**, o retorno pela **Entrada do aluno** e a retomada pelo código individual. `npm test` passou (23/23), o build passou e o Chrome confirmou o fluxo em viewport de 320 × 640. O aceite em celular físico via HTTPS segue pendente.

## Artes do convite de Ampert

- `src/components/student/StudentStory/index.tsx` carrega a recompensa de `src/assets/district-9-tributes.png` e aplica o fundo da sala de treinamento ao convite de Ampert e à pausa após a escolha.
- `scripts/visual-smoke.mjs` verifica o novo caminho do PNG e a renderização do fundo nas duas cenas em 320 × 640 e 1440 × 900. `npm test` passou (23/23), o build passou, o teste visual no Chrome passou e `git diff --check` passou. O aceite em celular físico via HTTPS segue pendente.

## Layout da recompensa do Distrito 9

- `src/components/student/StudentStory/index.tsx` e `src/app/story.module.css` ampliam a mensagem e reservam 46% da largura do bloco à imagem dos tributos em telas largas. Em telas estreitas, a imagem ocupa a largura do bloco abaixo da mensagem.
- `scripts/visual-smoke.mjs` verifica o tamanho do texto, a posição e a largura da imagem em 320 × 640 e 1440 × 900. `npm test` passou (23/23), o build passou, o teste visual no Chrome passou e `git diff --check` passou. O aceite em celular físico via HTTPS segue pendente.

## Altura da recompensa do Distrito 9

- `src/components/student/StudentStory/index.tsx` e `src/app/story.module.css` encaixam a recompensa na altura visível abaixo do menu. A arte usa o espaço restante e recorta a parte inferior conforme necessário, com a largura e a tipografia da versão anterior. Em alturas muito baixas ou com zoom elevado, a cena permite rolagem interna para manter o texto acessível.
- `scripts/visual-smoke.mjs` verifica o recorte e a ausência de rolagem da página e da cena em 320 × 640 e 1440 × 900. `npm test` passou (23/23), o build passou, o teste visual no Chrome passou e `git diff --check` passou. O aceite em celular físico por HTTPS segue pendente.

## Entrevista oral

- `server/domain/interview.mjs` contém as 45 perguntas fornecidas. A aplicação e o SQLite salvam cinco perguntas sorteadas sem repetição por aluno, a posição e a conclusão. A API entrega uma pergunta por vez e rejeita avanços de uma posição antiga.
- `src/components/student/StudentStory/` oferece **Start interview** pelas duas pausas da história e apresenta a entrevista com as artes existentes. O painel mostra o andamento ou a conclusão.
- `npm test` passou (24/24), o build e `git diff --check` passaram. O Chrome verificou as artes, a retomada após recarga e as cinco perguntas até a conclusão em tamanhos de celular e desktop. Os testes HTTP cobriram os três distritos e a retomada após reinício. Próximo aceite de ambiente na etapa 09: celular físico via HTTPS.

## Retrato do entrevistador

- `src/app/story.module.css` amplia o retrato de Ceaser na entrevista. `scripts/visual-smoke.mjs` verifica a altura ampliada e a largura da página em 320 × 640 e 1440 × 900.
- Os 24 testes, o build, o ensaio visual no Chrome e `git diff --check` passaram. O aceite em celular físico por HTTPS segue pendente.

## Retratos dos tributos nas estações

- `src/components/student/StationEncounter/index.tsx` aplica aos encontros e resultados de Panache, Maritte e Silka o mesmo layout de retrato ampliado da entrevista, definido em `src/app/story.module.css`.
- `scripts/visual-smoke.mjs` confirma a altura ampliada do retrato de Maritte em 320 × 640 e 1440 × 900. Os 24 testes, o build, o ensaio visual no Chrome e `git diff --check` passaram. O aceite em celular físico por HTTPS segue pendente.

## Domínio do ngrok no Vite

- `server/index.mjs` autoriza o domínio informado em `server.allowedHosts` ao iniciar o Vite. O teste HTTP inicia o Express com Vite e confirma resposta 200 para esse host e 403 para outro subdomínio do ngrok.
- Os 25 testes e o build passaram. O teste foi local com cabeçalho Host, sem abrir túnel. O próximo aceite de ambiente é verificar o endereço HTTPS em celular físico.

## Subdomínios do ngrok no desenvolvimento

- `server/index.mjs` aceita os subdomínios de `ngrok-free.app` na configuração do Vite. `tests/integration/session-http.test.mjs` verifica as duas entradas com o domínio informado, com outro subdomínio e com um domínio externo.
- Os 25 testes e o build passaram. As requisições de aceite foram locais. Para conferir o túnel em uso, reiniciar o processo de desenvolvimento e abrir as duas entradas pela URL HTTPS ativa.
