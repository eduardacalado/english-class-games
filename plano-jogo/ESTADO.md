# Retomada do projeto

Retomar em: etapas/06-ampert-saida.md
Estado: Machado e Tridente concluídos.
Última evidência: 11 testes e build passaram. HTTP e Chrome confirmaram as quatro decisões e as revisitas.
Próxima ação concreta: abrir etapas/06-ampert-saida.md e ligar Next à confirmação de pendências e à saída por perfil.

| Etapa | Estado |
|---|---|
| 01 Inventário | Concluída |
| 02 Base e sessão | Concluída |
| 03 Ficha e sala | Concluída |
| 04 Espada de ponta a ponta | Concluída |
| 05 Machado e tridente | Concluída |
| 06 Ampert e saída | Pendente |
| 07 Painel e correções | Pendente |
| 08 Artes e mobile | Pendente |
| 09 Entrega de aula | Pendente |

## Checkpoint da última sessão

- Banco e API em `server/db.mjs`, `server/index.mjs` e `server/stations.mjs` (substitui `server/sword.mjs`). Migração preserva IDs e aprovações da Espada e permite um bônus por aluno e estação.
- Componentes e conteúdo comuns em `src/StationEncounter.tsx`, `src/StationReview.tsx` e `src/station-content.ts` substituem os arquivos específicos da Espada. Integração em `src/StudentStory.tsx`, `src/main.tsx` e `src/story.css`. Seis WebPs de Silka e Maritte em `src/art/`.
- `npm test` passou (11/11), incluindo migração e revisão oral com material pendente em `test/sword.test.mjs` e as quatro decisões em `test/session-http.test.mjs`. `npm run build` e `git diff --check` passaram.
- Aceite HTTP: Machado deu +1 Combate, Tridente deu +1 Camuflagem, recusas mantiveram a ficha, revisitas mantiveram os resultados e o gabarito só saiu pela API da professora.
- Aceite no Chrome headless com professora e dois alunos: quatro escolhas, dois formulários de sete campos, gabarito no painel, quatro artes de resultado, retorno à sala e revisitas pelo botão Completed.
- Os itens atuais estão legíveis. O fluxo de revisão oral continua disponível e sinaliza material pendente quando configurado.
- Próximo ponto: `etapas/06-ampert-saida.md`. O botão Next ainda exibe o aviso de desenvolvimento.
