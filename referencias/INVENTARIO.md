# Inventário da apresentação

Fonte local: `referencias/apresentacao.pdf`. As páginas são numeradas a partir de 1.

| Páginas | Cena | Personagem ou expressão | Exercício ou resultado | Arquivo local | Situação |
|---|---|---|---|---|---|
| 1–4 | Abertura, arte do filme, cena no Hall of Justice e introdução dos tributos | — | — | apresentacao.pdf | Disponível |
| 5–10 | Fichas e mentores | Sthefanie e Mags (5–6), Kethelem e Wiress (7–8), Wagner e Beetee (9–10) | Gráficos nas pp. 5, 7 e 9 | apresentacao.pdf | Conferido |
| 11–12 | Abertura do treinamento e sala | — | Trident, Axe, Sword e Next | apresentacao.pdf | Disponível |
| 13–15 | Machado, encontro e escolhas | Silka, braços cruzados e expressão fechada | What ou which (15) | apresentacao.pdf | Legível |
| 16–17 | Machado, resultados | Silka séria (16), sorrindo (17) | Vai embora, +1 combate (16). Intimida o aluno, pontos iguais (17). | apresentacao.pdf | Conferido |
| 18–20 | Espada, encontro e escolhas | Panache sério, com espada e escudo | Ordinais (20) | apresentacao.pdf | Legível |
| 21–22 | Espada, resultados | Panache tenso (21), sorrindo (22) | Vitória, +1 combate (21). Intimida o aluno, pontos iguais (22). | apresentacao.pdf | Conferido |
| 23–25 | Tridente, encontro e escolhas | Maritte séria, braços cruzados | Dias da semana (25) | apresentacao.pdf | Legível |
| 26–27 | Tridente, resultados | Maritte sorrindo (26), contrariada (27) | Treino em dupla, +1 camuflagem (26). Treino individual, pontos iguais (27). | apresentacao.pdf | Conferido |
| 28–31 | Saída e convite a Keth e Wagner | Ampert com sorriso discreto (29–30) e aberto (31) | Possessivos (30–31). Consequências de Accept e Decline em aberto. | apresentacao.pdf | Folha repetida e legível |

## Gráficos

| Página | Perfil | Natação | Força física | Combate | Velocidade | Camuflagem |
|---|---|---:|---:|---:|---:|---:|
| 5 | Sthefanie Fernanda | 3 | 2 | 3 | 2 | 1 |
| 7 | Kethelem | 1 | 3 | 2 | 2 | 3 |
| 9 | Wagner Lucas | 1 | 3 | 1 | 2 | 2 |

## Atividades

### Página 15 — Machado

Complete the sentences with WHAT or WHICH.

- a) _____ is your favorite animal?
- b) _____ color do you prefer, blue or red?
- c) _____ do you usually eat for breakfast?
- d) _____ of these two books do you want to read?
- e) _____ is your mother's name?
- f) _____ T-shirt do you like more, the black one or the white one?
- g) _____ are you doing right now?

### Página 20 — Espada

Complete the sentences with the correct ordinal numbers. Write them in words.

- a) January is the _____ (1st) month of the year.
- b) My classroom is on the _____ (2nd) floor.
- c) March is the _____ (3rd) month of the year.
- d) Today is my _____ (12th) birthday.
- e) She finished the race in _____ (5th) place.
- f) Christmas is on the _____ (25th) of December.
- g) August is the _____ (8th) month of the year.

### Página 25 — Tridente

Answer the questions about the days of the week.

- a) How many days are there in a week?
- b) What day comes after Monday?
- c) What day comes before Friday?
- d) What day comes between Tuesday and Thursday?
- e) What are the two days of the weekend?
- f) If today is Wednesday, what day is tomorrow?
- g) If today is Saturday, what day was yesterday?

### Páginas 30–31 — Ampert

Pendência editorial. A autora precisa definir como as variantes das páginas 30 e 31 se associam às escolhas do convite. Os itens abaixo ficam catalogados para um único formulário após essa definição.

1. I have a new backpack. _____ backpack is blue.
2. Tom has a bicycle. _____ bicycle is very fast.
3. Anna has a cat. _____ cat is very cute.
4. We have a classroom. _____ classroom is big.
5. You have a pencil. _____ pencil is on the desk.
6. The dog has a ball. _____ ball is under the chair.
7. My parents have a car. _____ car is white.
8. Jack has a sister. _____ sister is a teacher.
9. Lucy has a book. _____ book is on the table.
10. We have a teacher. _____ teacher is very kind.
11. I have a brother. _____ brother is 10 years old.
12. The cat has a bed. _____ bed is very small.
13. You have a new phone. _____ phone is very nice.
14. The children have a playground. _____ playground is behind the school.

## Artes na versão web

Os WebPs de `src/art/` usam artes locais da apresentação. O estandarte da p. 1 abre o jogo. Os brasões das pp. 5, 7 e 9 aparecem no distrito e na ficha. Os mentores usam os retratos das pp. 6, 8 e 10. A sala usa o fundo limpo da p. 12. Silka, Panache e Maritte usam as poses de encontro e de resultado indicadas na tabela inicial. O convite de Ampert usa a pose da p. 29 e a pausa usa texto.

O PDF inclui botões ilustrados na p. 12, mas a extração não produziu ícones independentes. A versão web usa botões de texto em HTML e CSS para Trident, Axe e Sword.

## Revisão para a versão web

| Fonte no PDF | Implementação web |
|---|---|
| Gráficos das pp. 5, 7 e 9 | Barras em CSS com rótulos e valores em texto, a partir dos atributos listados acima. |
| Exercícios das pp. 15, 20 e 25 | Formulários HTML com os enunciados e campos rotulados, conforme a transcrição. |
| Exercício das pp. 30–31 | Os 14 itens da imagem compartilhada estão transcritos acima. O formulário aguarda a definição editorial. |
| Títulos, descrições, falas e resultados das pp. 5–10, 14, 16–17, 19, 21–22, 24, 26–27 e 29 | Títulos, parágrafos e valores em HTML. Fundos, balões e painéis em CSS. |
| Escolhas, estações, Next e Back das pp. 12–31 | Botões com rótulo em HTML e aparência em CSS. |

O gabarito do Tridente foi conferido na imagem incorporada da p. 25, fora da área visível no slide. Respostas na ordem a–g: Seven, Tuesday, Thursday, Wednesday, Saturday and Sunday, Thursday, Friday. A revisão da professora usa esse gabarito.

Os PNGs intermediários de exercícios, gráficos e sombras e suas máscaras foram removidos após a conferência. O [índice de imagens](assets/INDICE.md) registra os fundos, brasões, retratos e expressões preservados e as respectivas páginas de origem. O [fundo da sala na p. 12](assets/fundo-sala-treinamento-p12.png) está limpo e a [versão da p. 13](assets/fundo-sala-treinamento-desfocado-p13.png) é desfocada.
