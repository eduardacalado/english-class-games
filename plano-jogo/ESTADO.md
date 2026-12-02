# Retomada do projeto

Retomar em: etapas/09-entrega.md
Estado: preparação e ensaio local da aula concluídos. Validação no ambiente da aula pendente.
Última evidência: 22 testes e build passaram. No Chrome, o cancelamento preservou a turma e a confirmação removeu apenas a turma escolhida.
Próxima ação concreta: na verificação de aceite de etapas/09-entrega.md, confirmar a URL HTTPS do ngrok em um celular físico quando houver autorização para abrir o túnel. Usar a porta anunciada por npm start e seguir a seção de acesso pela internet do README.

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
| 09 Entrega de aula | Ensaio local concluído. Celular físico e túnel real pendentes. |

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
