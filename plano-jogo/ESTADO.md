# Retomada do projeto

Retomar em: etapas/09-entrega.md
Estado: artes e jogabilidade móvel verificadas.
Última evidência: 17 testes e build passaram. Chrome confirmou o fluxo em viewport móvel e a correção no painel de notebook.
Próxima ação concreta: abrir etapas/09-entrega.md e preparar o ensaio de aula com uma turma de teste e três acessos individuais.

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
| 09 Entrega de aula | Pendente |

## Checkpoint da última sessão

- Comparei os WebPs de `src/art/` com as páginas 5–10, 12, 14, 16–17, 19, 21–22, 24, 26–27 e 29 do PDF local. As fichas, mentores, encontros e resultados usam as artes correspondentes. Os controles da sala usam rótulos em HTML e CSS no lugar dos ícones independentes da p. 12.
- `src/StudentStory.tsx` e `src/story.css` exibem o estandarte também em telas estreitas e o brasão na ficha. Os campos mediam 38 px e agora medem no mínimo 44 px. `src/StationEncounter.tsx` direciona o foco ao encontro, exercício e resultado e indica quando o envio está sendo salvo. `index.html` permite redimensionar o conteúdo com o teclado virtual em navegadores compatíveis.
- Consultei as quatro folhas PNG e conferi suas transcrições, inclusive os 14 itens de possessivos compartilhados pelas pp. 30–31, e o gabarito do Tridente. Removi 31 PNGs de exercícios, gráficos e sombras, incluindo as máscaras correspondentes. `referencias/INVENTARIO.md` e `referencias/assets/INDICE.md` registram os equivalentes web, os arquivos preservados e suas páginas de origem.
- Após a limpeza, o Chrome headless confirmou abertura, distrito, ficha, mentora, sala, decisão, exercício, espera e resultado do Tridente em 320 × 640, sem rolagem horizontal ou ampliação e com as artes da mesma origem. Com altura reduzida para 300 px, o último campo ficou com foco e o botão Submit answers aceitou toque a escala 1. O teclado foi simulado pela alteração da viewport, sem aparelho físico.
- O painel em 1280 × 720 mostrou as sete respostas e o gabarito apenas para a professora. A aprovação apareceu no celular emulado e elevou Camouflage de 1 para 2. Com atraso de rede simulado, a estação exibiu os avisos de carregamento e salvamento antes da espera.
- `test/visual-references.test.mjs` verifica links, índice, atributos, contagem de itens transcritos e o gabarito preservado. `npm test` passou (17/17), `npm run build` passou e `git diff --check` passou.
- O formulário de possessivos continua aguardando a associação editorial das variantes. A retomada para a entrega de aula está em `etapas/09-entrega.md`.
