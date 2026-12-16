# 11 • The Arena

## Fluxo

1. Após o resultado do Patrocínio, cada aluno entra na Arena com **Enter the Arena**. A professora inicia a rodada quando os dois ou três inscritos estiverem na sala. O servidor fixa o grupo e o horário de abertura para a contagem de três segundos.
2. Cada aluno reserva uma mochila. A primeira reserva confirmada para uma opção vence. A última escolha fecha a rodada, leva todos ao inventário e desconta 1 Life do último aluno. Se alguém desconectar, pode retomar a escolha com seu código individual.
3. O inventário revela a mochila e inclui **1 sunflower-shaped bomb** para o Distrito 9. O quiz individual sorteia dez questões do banco do Patrocínio. De 8 a 10 acertos, o aluno conserva a vida que tinha ao iniciar o quiz. De 0 a 7, perde 1 Life na fuga. O resultado guarda o dano da fuga e o dano da disputa pela mochila.
4. **Continue** no resultado abre **The First Night**. Quando o registro confirma que o aluno não sofreu dano, a transição é segura. Com perda de 1 Life e mochila 2, o aluno pode usar bandagens e antisséptico. Com perda de 2 Life e mochila 1 ou 3, pode pedir um presente de patrocinador. As combinações restantes e os resultados antigos sem histórico têm transição neutra.
5. Nas cenas de ferimento, aceitar ou recusar leva a cinco questões. O resultado aplica vida e patrocínio uma única vez, após a última resposta. **Continue** leva os sobreviventes a [The Next Day](12-the-next-day.md). Com zero pontos de vida, abre o encerramento com a indicação de eliminação.
6. Sete corações mostram a vida durante a partida. O inventário, o resultado da fuga, a Primeira Noite e o combate mostram a variação de Life após o efeito. A partir da Arena, **Menu** mostra o gráfico de atributos e a ação **Sign out**. **Backpack** consulta os itens reais e pode ser fechado pelo botão, com Escape ou por toque fora.

## Sala de espera

A rota `/jogo/arena` usa o HUD dourado do jogo, com o brasão, os corações e o painel da mochila existentes. O aviso de espera ocupa a parte superior da cena, e o mesmo cenário acompanha a contagem e a escolha das mochilas. A arte em `public/arena/cornucopia-sunset.webp` foi criada com o ImageGen integrado a partir da Cornucópia do projeto e da referência visual enviada.

<details>
<summary>Prompt da arte</summary>

Use case: lighting-weather. Create a full-bleed wide 16:9 game background. Image 1 is the target landscape, with the existing five-spire white, golden and purple Cornucopia, orchard hills, groomed grass and convergent rows of flowers. Image 2 is the exact style and composition reference. Reproduce the clean landscape behind its UI: centerpiece on the horizontal center, spire tip at 31% height, plinth at 83%, landscaped flower beds running out the bottom, with stormy dark clouds in the upper center and warm sunlight opening in the sky at upper right. Reframe the first image to match the second, including its larger sky and strong golden-hour realism. Preserve the architecture and flower garden. Fill the entire frame with the photograph-like scene. Remove all UI, typography, borders, menu, logo, hearts, status box, and backpack button. Only the uninterrupted scenery, including behind all the original UI elements.

</details>

## Operação e retomada

- A professora acompanha a presença no painel. Durante a escolha compartilhada, a limpeza de fases dos participantes fica bloqueada.
- O painel mostra **Life** de cada aluno a partir da entrada na Arena. **Reiniciar Arena**, na ficha de qualquer aluno que chegou à fase, devolve todos os participantes da Arena da turma à sala de espera com 7 Life. A rodada, os inventários e as respostas da Arena são reiniciados. O progresso das fases anteriores é preservado.
- Após a rodada, limpar o progresso individual apaga a entrada e o quiz da Arena do aluno e mantém as reservas da rodada já concluída. Uma nova rodada requer que todos os inscritos estejam novamente na sala da Arena.
- O servidor guarda as escolhas, as perguntas, as respostas e as consequências no SQLite. Cada cliente consulta somente o próprio inventário e quiz. A mesma resposta à mesma pergunta pode ser reenviada sem alterar o resultado. Voltar à primeira noite após o encerramento mostra o resultado salvo.

## Aceite

- Cobrir turmas de dois e três alunos, escolha simultânea da mesma mochila, reconexão, retomada após reinício e perdas de 1 Life na rodada e no quiz.
- Conferir as artes, as opções por teclado e toque, a mochila na terceira pergunta e a retomada do resultado no Playwright. Cobrir a transição segura, os dois ferimentos e o encerramento.
- Conferir o gráfico e o menu sem links para outras fases, o Life no painel e o retorno de todos os participantes à sala após a professora reiniciar a Arena.
- Para reproduzir a transição segura, escolha a mochila antes do último aluno e acerte ao menos 8 questões. Para o ferimento leve, escolha a mochila 2 por último e acerte 9 questões. Para o ferimento grave, escolha a mochila 1 ou 3 por último e acerte até 7 questões.
