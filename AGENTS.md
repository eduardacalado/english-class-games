# Instruções do projeto para o Codex

O projeto é um jogo narrativo para aula de inglês. A professora cria uma turma e distribui três códigos individuais. Cada aluno tem seu próprio perfil, progresso e resultados. Mantenha a interface do aluno em inglês e o painel da professora em português.

## Como retomar uma etapa

1. Leia `plano-jogo/ESTADO.md` e abra a etapa indicada em “Retomar em”. Consulte as referências listadas na etapa, o código envolvido e as alterações locais antes de editar. Preserve o trabalho existente.
2. Use `plano-jogo/ROTEIRO.md` para fatos narrativos, `plano-jogo/REGRAS.md` para as regras da versão web e `referencias/INVENTARIO.md` para exercícios e páginas de origem. O índice em `referencias/assets/INDICE.md` mapeia as artes extraídas e suas máscaras.
3. Implemente o escopo da etapa, acrescente os testes e execute o aceite descrito nela. Atualize `plano-jogo/ESTADO.md` com os arquivos alterados, as verificações realmente executadas, os resultados e a próxima ação concreta. Se a etapa estiver incompleta, registre o ponto exato de retomada.

## Estrutura

- `src/` contém o frontend React, TypeScript e Vite. `main.tsx` reúne as entradas do aluno e da professora, `StudentStory.tsx` coordena as cenas e `StationEncounter.tsx` e `StationReview.tsx` compartilham o fluxo das estações. O conteúdo das estações fica em `station-content.ts`, os perfis em `profiles.ts` e os atributos iniciais compartilhados em `tribute-attributes.json`. As artes usadas na aplicação ficam em `src/art/`.
- `server/` contém o Express e o SQLite. `index.mjs` expõe a API relativa em `/api`, `db.mjs` cria e migra o banco, `progression.mjs` define o avanço inicial e `stations.mjs` controla tentativas, revisão e resultados. A identidade vem da sessão autenticada. Valide decisões, permissões e recompensas no servidor e preserve os dados existentes ao migrar.
- `test/` contém testes no executor nativo do Node. Use SQLite temporário ou em memória e dados fictícios.
- `referencias/` guarda o PDF e as artes de referência. Use HTML para enunciados, formulários, falas e botões, e CSS para os gráficos. Mantenha gabaritos da professora fora das respostas da API do aluno.
- `README.md` e `.env.example` descrevem o ambiente local. Em modo de aula, o Express serve a aplicação compilada e a API pela mesma origem.

## Testes e commits

- Para cada alteração de código, crie ou amplie testes unitários do comportamento alterado e adicione integração quando envolver API, autenticação ou persistência. Para alterações sem código, faça a verificação correspondente e registre o resultado.
- Antes de encerrar, execute `npm test`, `npm run build` e o aceite específico da etapa. Informe falhas e verificações pendentes.
- Ao concluir uma tarefa com alterações, apresente o resultado e pergunte se o usuário quer um commit. Se ele já tiver pedido o commit na mesma tarefa, conclua-o com a autorização existente.
