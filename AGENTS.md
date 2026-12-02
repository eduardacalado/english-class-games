# Instruções do projeto para o Codex

## O projeto

Hunger Games Class é um jogo narrativo para aulas de inglês. Em `/professora`, a professora cria uma turma e compartilha o código de inscrição. Até três alunos podem se cadastrar em `/`, escolher um distrito e receber um código individual para retomar o progresso. Cada aluno passa pela ficha, conhece seu mentor e realiza a estação do distrito. A professora acompanha o progresso, devolve respostas ou aprova atividades por escrito ou oralmente. O SQLite guarda sessões, escolhas e tentativas.

Mantenha a interface do aluno em inglês e o painel da professora em português. Em modo de aula, o Express entrega o build e a API relativa em `/api` pela mesma origem. O README explica como iniciar a aplicação.

## Como retomar uma etapa

1. Leia `plano-jogo/ESTADO.md` e abra a etapa indicada em “Retomar em”. Consulte as referências listadas na etapa, o código envolvido e as alterações locais antes de editar. Preserve o trabalho existente.
2. Use `plano-jogo/ROTEIRO.md` para fatos narrativos, `plano-jogo/REGRAS.md` para as regras da versão web e `referencias/INVENTARIO.md` para exercícios e páginas de origem. O índice em `referencias/assets/INDICE.md` mapeia as artes extraídas e suas máscaras.
3. Implemente o escopo da etapa, acrescente os testes e execute o aceite descrito nela. Atualize `plano-jogo/ESTADO.md` com os arquivos alterados, as verificações realmente executadas, os resultados e a próxima ação concreta. Se a etapa estiver incompleta, registre o ponto exato de retomada.

## Estrutura

- `src/pages/` reúne as duas entradas. `src/components/` agrupa componentes de aluno, professora e compartilhados. `src/api/` concentra contratos e operações HTTP. `src/content/` guarda conteúdo público e `src/assets/` guarda as artes usadas no jogo. Os atributos iniciais ficam em `shared/tribute-attributes.json`.
- `server/index.mjs` monta o Express. `server/http/` recebe requisições, `server/application/` coordena operações do jogo, `server/domain/` concentra regras puras e `server/infrastructure/` lida com SQLite.
- `tests/` agrupa testes unitários, de integração e de referências no executor nativo do Node. Use SQLite temporário ou em memória e dados fictícios.
- `referencias/` guarda o PDF e as artes de referência. Use HTML para enunciados, formulários, falas e botões, e CSS para os gráficos. Mantenha gabaritos da professora fora das respostas da API do aluno.
- `README.md` e `.env.example` descrevem o ambiente local. Em modo de aula, o Express serve a aplicação compilada e a API pela mesma origem.

## Regras de código

- Organize cada página ou componente em uma pasta com `index.tsx` para JSX e composição e `style.ts` para expor as classes do CSS Module. Use `useNome.ts` quando houver estado, efeitos ou coordenação de eventos. Coloque regras puras em funções independentes do React.
- Mantenha a apresentação dependente de propriedades e concentre as chamadas ao servidor em `src/api/`. Use tipos explícitos nos contratos, preserve HTML semântico e confira foco, teclado e layouts estreitos.
- Mantenha o domínio independente de Express e SQLite. Passe as dependências de persistência aos casos de uso. Preserve as transações e obtenha a identidade pela sessão autenticada. Valide transições, permissões e recompensas no servidor e preserve dados existentes ao migrar.
- Dê nomes que expressem responsabilidade e extraia módulos quando houver uma fronteira clara ou reutilização real. Prefira funções pequenas e dependências explícitas.

## Testes e commits

- Para cada alteração de código, crie ou amplie testes unitários do comportamento alterado e adicione integração quando envolver API, autenticação ou persistência. Para alterações sem código, faça a verificação correspondente e registre o resultado.
- Antes de encerrar, execute `npm test`, `npm run build` e o aceite específico da etapa. Informe falhas e verificações pendentes.
- Ao concluir uma tarefa com alterações, apresente o resultado e pergunte se o usuário quer um commit. Se ele já tiver pedido o commit na mesma tarefa, conclua-o com a autorização existente.
