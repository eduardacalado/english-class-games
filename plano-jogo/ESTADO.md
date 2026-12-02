# Retomada do projeto

Retomar em: etapas/05-machado-tridente.md
Estado: Espada ponta a ponta concluída.
Última evidência: 9 testes e build passaram. Aceite HTTP e Chrome confirmaram bônus único, isolamento e devolução.
Próxima ação concreta: abrir etapas/05-machado-tridente.md e usar o fluxo da Espada para os exercícios das pp. 15 e 25.

| Etapa | Estado |
|---|---|
| 01 Inventário | Concluída |
| 02 Base e sessão | Concluída |
| 03 Ficha e sala | Concluída |
| 04 Espada de ponta a ponta | Concluída |
| 05 Machado e tridente | Pendente |
| 06 Ampert e saída | Pendente |
| 07 Painel e correções | Pendente |
| 08 Artes e mobile | Pendente |
| 09 Entrega de aula | Pendente |

## Checkpoint da última sessão

- Banco e API em `server/db.mjs`, `server/index.mjs` e `server/sword.mjs`; resultado e bônus derivam da mesma aprovação persistida. Reenvio após devolução recebe outro ID.
- Encontro, formulário e revisão em `src/SwordEncounter.tsx`, `src/SwordReview.tsx` e `src/sword-content.ts`, com integração em `src/main.tsx`, `src/StudentStory.tsx`, `src/StoryControls.tsx`, `src/api.ts`, `src/story.css`, `src/profiles.ts` e `src/tribute-attributes.json`. Três WebPs de Panache em `src/art/`.
- `npm test` passou (9/9), incluindo `test/sword.test.mjs` e `test/session-http.test.mjs`. `npm run build` e `git diff --check` passaram.
- Aceite HTTP: Sthefanie 3→4, Wagner em espera com 1, aprovação repetida e antiga rejeitadas, respostas preservadas após devolução e fuga sem bônus. Revisitar manteve o resultado.
- Aceite no Chrome headless com quatro clientes isolados: formulário com sete campos, atualização automática, aprovação escrita, recarga, devolução com os sete campos preenchidos, aprovação oral e fuga com retorno à sala.
- Próximo ponto: `etapas/05-machado-tridente.md`. Ligar Axe e Trident aos exercícios e resultados de Silka e Maritte; a saída continua em desenvolvimento.
