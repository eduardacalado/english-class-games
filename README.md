# Hunger Games Class

Jogo narrativo para aula de inglês. Cada turma recebe até três alunos, com código, progresso e resultados individuais.

## Instalação e configuração

Na raiz do projeto, com Node.js 20.18 ou superior e npm, execute os comandos abaixo. Se a sua plataforma precisar compilar o better-sqlite3, instale também as ferramentas do node-gyp.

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

O Express serve a aplicação compilada, as artes e a API `/api` pela mesma origem. O endereço local padrão é `http://127.0.0.1:3000`. Se os celulares acessarem pela rede local, abra o IP do computador que executa o servidor, com a mesma porta. Se a porta estiver ocupada, escolha outra em `PORT`, reinicie e use o endereço exibido no log.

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
3. Cada aluno abre `/` no próprio dispositivo ou em um perfil separado do navegador, seleciona **Register for the first time** e informa o código da turma, o nome e o distrito. **Save and join** salva o cadastro e abre o jogo.
4. No painel, entregue a cada aluno o **Código individual** exibido ao lado de seu nome. Nos próximos acessos, o aluno usa esse código no campo **Access code**. Para trocar de aluno no mesmo dispositivo, abra **Menu** e selecione **Sign out** para voltar à tela de login. Abas do mesmo perfil de navegador compartilham a sessão.
5. No painel, revise primeiro os envios em **Aguardando revisão**. Depois do reinício, abra o painel e selecione **Retomar** ao lado do nome da turma. Os códigos, o progresso e o histórico vêm do mesmo banco SQLite.

Para remover uma turma, abra-a no painel, selecione **Excluir turma** e confirme em **Excluir definitivamente**. A exclusão apaga os cadastros, respostas, progresso e códigos da turma e invalida as sessões dos seus alunos.

## Desenvolvimento e próxima cena

Com `.env` configurado, `npm run dev` inicia o Express com Vite para desenvolvimento. Execute `npm test` para os testes, `npm run typecheck` para o TypeScript e `npm run build` antes de usar o modo de aula.

Por exemplo, quando houver roteiro para continuar a pausa do Distrito 4, acrescente `['training-pause', 'after-training']` ao mapa `nextScenes` de `server/domain/progression.mjs`. O endpoint `POST /api/student/advance` já confere a cena salva na sessão e persiste a transição. Em `src/components/student/StudentStory/index.tsx`, adicione `'after-training'` ao tipo `Scene` em `src/api/contracts.ts`, renderize a nova cena em inglês e use `next('Continue')` na pausa do Distrito 4. Em `src/components/teacher/ClassDashboard/index.tsx`, adicione o rótulo em português ao mapa `sceneLabels`. Atualize os testes de progressão e HTTP para cobrir o avanço e a retomada da nova cena após recarga.

## Teste das imagens no navegador

Execute `npm run test:visual` com o Google Chrome instalado. Para usar outro executável Chromium, defina `CHROME_BIN` com o caminho dele. O comando compila e abre a aplicação com um banco temporário. Ele verifica as artes da jornada do Distrito 4 e compara capturas com o fundo visível e oculto na sala e no formulário do Tridente, em tamanho de celular e desktop.

## Pre-commit

Ative o hook versionado uma vez por clone.

```sh
git config --local core.hooksPath .githooks
```

O hook roda `npm test` e `npm run build` com os arquivos do checkout e interrompe o commit se algum comando falhar.
