# 11 • The Arena

## Fluxo

1. Após o resultado do Patrocínio, cada aluno entra na Arena com **Enter the Arena**. A professora inicia a rodada quando os dois ou três inscritos estiverem na sala. O servidor fixa o grupo e o horário de abertura para a contagem de três segundos.
2. Cada aluno reserva uma mochila. A primeira reserva confirmada para uma opção vence. A última escolha fecha a rodada, leva todos ao inventário e desconta 1 Life do último aluno. Se alguém desconectar, pode retomar a escolha com seu código individual.
3. O inventário revela a mochila e inclui **Sunflower shaped bombs (3)** para o Distrito 9. O quiz individual sorteia dez questões do banco do Patrocínio. O aluno precisa de oito acertos para escapar sem perder Life.
4. O menu do aluno mostra os atributos vigentes e os pontos de Life. A Arena começa em 7 Life. O resultado do quiz encerra esta etapa.

## Operação e retomada

- A professora acompanha a presença no painel. Durante a escolha compartilhada, a limpeza de fases dos participantes fica bloqueada.
- Após a rodada, limpar o progresso individual apaga a entrada e o quiz da Arena do aluno e mantém as reservas da rodada já concluída. Uma nova rodada requer que todos os inscritos estejam novamente na sala da Arena.
- O servidor guarda as escolhas, as perguntas, as respostas e as consequências no SQLite. Cada cliente consulta somente o próprio inventário e quiz. A mesma resposta à mesma pergunta pode ser reenviada sem alterar o resultado.

## Aceite

- Cobrir turmas de dois e três alunos, escolha simultânea da mesma mochila, reconexão, retomada após reinício e perdas de 1 Life na rodada e no quiz.
- Conferir as artes, as opções por teclado e toque e o menu de atributos no cenário Playwright da Arena. O cenário começa no resultado do Patrocínio e termina no resultado da Cornucópia.
