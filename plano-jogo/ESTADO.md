# Retomada do projeto

Retomar em: etapas/07-painel.md
Estado: saída da sala e convite de Ampert concluídos.
Última evidência: 13 testes e build passaram. HTTP e Chrome confirmaram as saídas dos três perfis e a persistência das escolhas.
Próxima ação concreta: abrir etapas/07-painel.md e ampliar o painel atual com cena, atributos, pendências e histórico dos três alunos.

| Etapa | Estado |
|---|---|
| 01 Inventário | Concluída |
| 02 Base e sessão | Concluída |
| 03 Ficha e sala | Concluída |
| 04 Espada de ponta a ponta | Concluída |
| 05 Machado e tridente | Concluída |
| 06 Ampert e saída | Concluída |
| 07 Painel e correções | Pendente |
| 08 Artes e mobile | Pendente |
| 09 Entrega de aula | Pendente |

## Checkpoint da última sessão

- `server/progression.mjs`, `server/index.mjs` e `server/db.mjs` validam a saída pelo perfil da sessão e salvam a escolha de Ampert junto com a transição para a pausa. O banco cria a tabela de escolhas preservando participantes e tentativas existentes.
- `src/StudentStory.tsx`, `src/main.tsx`, `src/story.css` e `src/art/ampert.webp` implementam a confirmação de pendências, o convite, as pausas e a atualização da escolha no painel da professora.
- `referencias/INVENTARIO.md` registra a pendência editorial das páginas 30–31. O formulário aguarda a autora definir a associação das variantes com as escolhas do convite.
- `test/progression.test.mjs` e `test/session-http.test.mjs` cobrem o encaminhamento por perfil, a confirmação exigida com pendências, a saída direta com três estações concluídas, as permissões e a persistência após reinício. O aceite HTTP confirmou Kethelem com Accept, Wagner com Decline e Sthefanie na pausa. Os atributos permaneceram iguais e as pausas não permitiram retornar à Espada.
- `npm test` passou (13/13), `npm run build` passou e `git diff --check` passou.
- Chrome headless com sessões distintas confirmou a lista das três pendências, Cancel mantendo Kethelem na sala, a arte do convite, Next direto para Wagner com as três estações marcadas Completed, as pausas após recarga e Aceitou/Recusou no painel aberto.
- A etapa 07 começa em `etapas/07-painel.md`. A tabela da turma já mostra as escolhas de Ampert e atualiza os dados periodicamente.
