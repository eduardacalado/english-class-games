# Hunger Games Class

Base de uma aula de inglês com acesso da professora e códigos individuais para três participantes por turma.

## Desenvolvimento local

Requer Node.js 20.18 ou superior e npm. Em plataformas sem binário pré-compilado do better-sqlite3, são necessárias as ferramentas de compilação do node-gyp.

```sh
npm ci
cp .env.example .env
npm run dev
```

Depois de copiar o arquivo, preencha `TEACHER_PASSWORD` em `.env` antes de iniciar o servidor. Abra /professora para entrar, criar uma turma ou retomar uma turma existente. Distribua a cada participante apenas o código dele. Os alunos entram em / usando navegadores ou dispositivos separados.

## Modo de aula

```sh
npm run build
npm start
```

O servidor serve o frontend e a API na mesma origem. Por padrão, escuta em http://127.0.0.1:3000 e guarda as turmas e sessões em `data/class.sqlite`. Para acesso de outros dispositivos da rede local, configure `HOST=0.0.0.0` e use o endereço IP da máquina servidora. Ao servir por HTTPS, configure `COOKIE_SECURE=true`.

Execute `npm test` para rodar os testes unitários da base de turmas e o teste de integração da API com SQLite temporário. Execute `npm run typecheck` para verificar o TypeScript.

## Pre-commit

Ative o hook versionado uma vez por clone:

```sh
git config --local core.hooksPath .githooks
```

O hook roda `npm test` e `npm run build` com os arquivos do checkout e interrompe o commit se algum comando falhar.
