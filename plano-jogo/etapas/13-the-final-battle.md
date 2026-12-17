# 13 • The Final Battle

## Fluxo

1. Quando todos os sobreviventes concluírem The Next Day, o servidor cria uma partida compartilhada para a turma. Quem já foi eliminado pode entrar como espectador. As vidas existentes são preservadas.
2. A ordem inicial dos tributos vivos é sorteada uma vez e mantida. Cada turno ataca o próximo tributo vivo; eliminações são ignoradas e a sequência retorna ao início quando necessário.
3. O atacante responde três perguntas, uma por vez, com dez segundos por pergunta. Três acertos causam um ponto de dano no alvo. Um ou mais erros encerram o turno sem dano.
4. Um tributo vivo do Distrito 9 pode usar sua bomba uma vez na partida enquanto outro jogador responde, até a terceira pergunta. Ela acrescenta três perguntas ao turno atual e mantém as respostas e o prazo da pergunta em andamento.
5. Ao perder a última vida, o tributo é eliminado e passa a assistir. A batalha termina quando resta um único sobrevivente, que é apresentado como vencedor.

## Persistência e validação

- `arena_rounds.final_battle` guarda ordem, turnos, perguntas, respostas, prazos absolutos, uso da bomba, vidas, eliminações e vencedor. Ações são validadas pelo servidor dentro de transações imediatas, e consultas avançam temporizadores expirados.
- A fase reutiliza o banco de perguntas existente, o HUD, as vidas, a mochila, os avatares e os componentes de quiz. O reset da Arena remove também a partida final.
- Os testes unitários e HTTP cobrem sequência, dano, erros, tempo expirado, bomba, duplicação, eliminação, retomada após reinício e vitória. O Playwright valida três sessões sincronizadas e as quatro resoluções definidas no aceite.
- Próxima validação: partida completa em celulares físicos na rede usada em aula.
