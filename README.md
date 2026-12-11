# Hunger Games Class

Jogo narrativo para aula de inglês. Cada turma recebe até três alunos, com código, progresso e resultados individuais.

## Instalação e configuração

Na raiz do projeto, com Node.js 20.19+ ou 22.12+ e npm, execute os comandos abaixo. Se usar nvm, execute `nvm use` para selecionar a versão de `.nvmrc`. Se a sua plataforma precisar compilar o better-sqlite3, instale também as ferramentas do node-gyp.

```sh
npm ci
cp .env.example .env
```

Copie o modelo apenas na primeira configuração. Em `.env`, defina uma senha própria da professora em `TEACHER_PASSWORD`. O arquivo `.env` é local e fica fora do Git.

| Variável | Configuração de aula |
|---|---|
| `TEACHER_PASSWORD` | Senha de acesso ao painel. |
| `HOST` | `127.0.0.1` para o computador da professora e para o ngrok na mesma máquina. Use `0.0.0.0` se os dispositivos forem acessar diretamente pela rede local. |
| `PORT` | `3000` por padrão. Confira a porta na mensagem `HTTP listening on ...` ao iniciar. |
| `DATABASE_PATH` | `data/class.sqlite` por padrão. Use o mesmo arquivo para recuperar a turma após reiniciar. |
| `COOKIE_SECURE` | `false` para o ensaio local por HTTP. Use `true` para acessar pelo endereço HTTPS do ngrok. |

## Modo de aula

```sh
npm run build
npm start
```

O Next.js serve a aplicação compilada, as artes e a API `/api` pela mesma origem. O endereço local padrão é `http://127.0.0.1:3000`. Se os celulares acessarem pela rede local, abra o IP do computador que executa o servidor, com a mesma porta. Se a porta estiver ocupada, escolha outra em `PORT`, reinicie e use o endereço exibido no log.

## Acesso pela internet com ngrok

Quando for abrir o acesso da aula, instale o agente oficial na máquina do servidor e configure o authtoken da sua conta. [Guia oficial do ngrok](https://ngrok.com/docs/gateway/endpoints/agent-cli-quickstart)

```sh
ngrok config add-authtoken SEU_AUTHTOKEN
```

Configure `COOKIE_SECURE=true` em `.env` e inicie o servidor com `npm start`. Em outro terminal, encaminhe a porta que apareceu no log. O exemplo usa a porta padrão.

```sh
ngrok http 127.0.0.1:3000
```

Use a URL HTTPS indicada pelo ngrok. Para a professora, acrescente `/professora` ao endereço. Para o aluno, use a raiz desse mesmo endereço. Ao terminar a aula, encerre o ngrok com Ctrl+C e depois pare o servidor.

## Criar ou retomar uma turma

1. Na tela inicial, selecione **Teacher access** ou abra `/professora` diretamente. Entre com a senha configurada no servidor.
2. Digite o nome da turma, selecione **Criar turma** e compartilhe o **Código de inscrição da turma** que aparece no painel.
3. Cada aluno abre `/` no próprio dispositivo ou em um perfil separado do navegador, seleciona **Register for the first time** e informa o código da turma, o nome e o distrito. **Save and join** salva o cadastro e abre a primeira etapa do jogo.
4. No painel, entregue a cada aluno o **Código individual** exibido ao lado de seu nome. Nos próximos acessos, o aluno usa esse código no campo **Access code**. Para trocar de aluno no mesmo dispositivo, abra **Menu** e selecione **Sign out** para voltar à tela de login. Abas do mesmo perfil de navegador compartilham a sessão.
5. No painel, revise primeiro os envios em **Aguardando revisão**. Depois do reinício, abra o endereço da turma em `/professora/turmas/:turmaId` ou selecione **Retomar** na lista. Se a sessão venceu, entre novamente pelo mesmo endereço. Os códigos, o progresso e o histórico vêm do mesmo banco SQLite.

Para remover uma turma, abra-a no painel, selecione **Excluir turma** e confirme em **Excluir definitivamente**. A exclusão apaga os cadastros, respostas, progresso e códigos da turma e invalida as sessões dos seus alunos.

No progresso de um aluno, **Reabrir última fase** permite refazer a fase mais recente disponível: Treinamento, Entrevista ou Patrocínio. **Limpar fases** apaga as respostas e escolhas das etapas, remove os resultados das estações e do patrocínio e o devolve à Abertura. O cadastro e o distrito são mantidos.

## Retomar e revisitar cenas

`/jogo` abre a etapa salva da partida. Cada cena tem uma URL própria. Pelo botão **Voltar** ou pelo **Menu**, o aluno pode abrir cenas visitadas em modo de leitura e usar **Return to current scene** para retomar a partida. Abrir uma etapa que ainda não foi visitada leva à etapa salva. A revisão de uma cena não altera respostas, escolhas ou bônus.

## Quiz de patrocínio

Depois da entrevista, **Next** abre a apresentação do quiz. A partir de **Start quiz**, o aluno tem 15 segundos para responder cada uma das sete perguntas sorteadas. A nota combina acertos e bônus de velocidade. A ficha e o painel mostram o patrocínio conquistado. O banco inicial fica em `src/server/content/english-review.json` e o gabarito é usado pelo servidor.

## Desenvolvimento e próxima cena

Com `.env` configurado, `npm run dev` inicia o Next.js em modo de desenvolvimento. Execute `npm test` para compilar o app e rodar o Jest, `npm run typecheck` para verificar o TypeScript e `npm run build` antes de usar o modo de aula. As rotas ficam em `src/app/` e cada `page.tsx` compõe o próprio conteúdo. Componentes exclusivos ficam em `_components/` da rota ou do grupo que os usa. A interface compartilhada fica em `src/components/`, as operações HTTP do cliente em `src/http/` e o código do servidor em `src/server/`.

Para adicionar uma etapa, declare a cena em `src/http/contracts.ts`, associe a URL em `src/app/(student)/jogo/_components/gameRoutes.ts` e crie um `page.tsx` correspondente. Acrescente ao servidor a transição permitida em `src/server/domain/progression.mjs` ou no caso de uso responsável por ela. O avanço precisa partir da etapa salva para entrar no histórico. Use `GameScene` para a moldura e a apresentação de leitura. Atualize o rótulo do painel em `src/app/(teacher)/professora/turmas/[turmaId]/_components/ClassDashboard/index.tsx` e cubra avanço, acesso direto e recarga nos testes.

## Testes no navegador

```sh
npx playwright install chromium
npm run test:e2e
```

O Playwright inicia o build de produção com SQLite temporário. Os cenários cobrem as artes e o layout, o histórico do navegador, a sessão vencida e o fluxo da professora com três alunos em contextos isolados. Em caso de falha, o trace fica em `test-results/`. Se você já tiver Chrome ou Chromium instalado, defina `CHROME_BIN` com o caminho do executável.

## Backup do banco

Antes de trocar a versão do aplicativo, pare o servidor e faça um backup consistente do SQLite. O comando abaixo inclui alterações registradas no WAL. Use o caminho configurado em `DATABASE_PATH` quando ele for diferente do padrão.

```sh
node --input-type=module -e '
import Database from "better-sqlite3";
const db = new Database(process.argv[1], { readonly: true, fileMustExist: true });
try { await db.backup(process.argv[2]); } finally { db.close(); }
' data/class.sqlite "data/class-backup-$(date +%Y%m%d-%H%M%S).sqlite"
```

Se precisar voltar ao servidor anterior, confira a compatibilidade em uma cópia antes de usá-lo com o banco atual. Reserve a restauração do backup para recuperação de dados.

## Pre-commit

Ative o hook versionado uma vez por clone.

```sh
git config --local core.hooksPath .githooks
```

O hook roda `npm test` e `npm run build` com os arquivos do checkout e interrompe o commit se algum comando falhar.
