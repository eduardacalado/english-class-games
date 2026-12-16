# English Class Games | The First Night

Implemente e valide a próxima fase do jogo em eduardacalado/english-class-games. Ajuste também a saída da Cornucópia, o indicador de vidas e o acesso à mochila. Trabalhe no projeto existente e entregue o fluxo jogável. Mantenha a interface do jogo em inglês.

## 1. Encontre o fluxo real

Leia o AGENTS.md aplicável e localize a seção compartilhada de 10 perguntas, a saída da Cornucópia, a escolha das mochilas, o banco de perguntas, o estado de vida e patrocínio e a transição entre fases. Confira como o jogo salva e restaura cada partida. Reutilize os componentes, estilos e mecanismos existentes. Limite as alterações a esse jogo.

## 2. Ajuste a saída da Cornucópia

Ao concluir as 10 perguntas da seção compartilhada, considere 9/10 e 10/10 uma saída segura. O jogador mantém a vida que tinha ao entrar nessa seção e sai sem novo ferimento. Se o jogo descontar vida por erro imediatamente, ajuste o cálculo para que o primeiro erro permitido não cause dano nem eliminação prematura. Preserve as regras atuais para 0 a 8 acertos e os demais caminhos de saída.

Registre o dano efetivamente sofrido na fase anterior por jogador e por partida. Use esse dado para escolher a cena da primeira noite. Não deduza o ferimento por 7 menos a vida atual. Por exemplo, quem entrou com 6 e saiu com 6 após 9 acertos continua com 6 e não recebeu um novo ferimento. O dano da Cornucópia já foi aplicado e não deve ser descontado outra vez na abertura da noite.

## 3. The First Night

Apresente o título e escolha uma única cena conforme o resultado anterior. Use o identificador real da mochila 2, verificando como o projeto numera as mochilas.

| Vidas perdidas na fase anterior | Mochila | Cena |
| --- | --- | --- |
| 0 | Qualquer | Noite sem ferimento novo |
| 1 | Mochila 2 | Ferimento leve com opção de tratamento |
| 2 | Qualquer situação sem a mochila 2 | Ferimento grave com opção de patrocínio |

Confira se as duas cenas de ferimento são alcançáveis pelas regras atuais. Se alguma for impossível, implemente e teste a regra isolada e informe a causa. Não altere o dano de 0 a 8 acertos para forçar o cenário.

**Casos sem regra explícita.** Se houver outra combinação, como perder 1 vida sem a mochila 2 ou perder 2 com ela, preserve qualquer comportamento já definido no jogo. Na ausência dele, apresente o título e permita continuar sem efeito adicional, sem dizer que o jogador saiu ileso. Faça o mesmo para partidas antigas sem histórico confiável. Para quem saiu em segurança, use uma transição breve, por exemplo “You made it out safely. Night falls.” e “Continue”. Não invente perguntas extras, recompensas ou penalidades nessas transições.

### Escolha e perguntas

Em cada cena de ferimento, mostre primeiro a decisão. Tanto aceitar quanto recusar leva a uma única rodada de 5 perguntas do banco existente. Deixe isso claro antes da escolha com “You’ll answer five questions either way.” Ao aceitar, explique “Get all five right to succeed.” Ao recusar, sinalize a perda fixa correspondente antes da confirmação.

Siga a seleção de perguntas do jogo, sem repetir questões dentro da rodada quando houver 5 disponíveis. Mostre uma por vez e indique o progresso, por exemplo “Question 2 of 5”. Mesmo que a primeira resposta esteja errada, conclua as 5. Preserve o feedback pedagógico existente. Nesta rodada, desative qualquer desconto automático de vida por pergunta. Aplique um único resultado após a quinta resposta. Na recusa, o desempenho não muda a consequência.

### Ferimento leve

“You have a small wound. Do you want to use your bandages and antiseptic?”

Botões “Use bandages and antiseptic” e “Leave it untreated”.

| Escolha | Acertos | Mensagem | Vida |
| --- | --- | --- | --- |
| Aceitou | 5/5 | Your wound is now well treated. | +1 |
| Aceitou | 0 a 4 | You couldn't treat your wound. | −1 |
| Recusou | Qualquer | You have an untreated wound. | −1 |

### Ferimento grave

“You have a big wound. Do you want to try for a sponsor gift?”

Botões “Ask for a sponsor gift” e “Leave it untreated”.

| Escolha | Acertos | Mensagem | Vida | Patrocínio |
| --- | --- | --- | --- | --- |
| Aceitou | 5/5 | Your sponsors liked your performance and sent you medicine for your wound. | +1 | +1 |
| Aceitou | 0 a 4 | The sponsors didn't like your performance. | −1 | 0 |
| Recusou | Qualquer | You have a big untreated wound. | −2 | 0 |

Exiba a mensagem e, logo abaixo, os efeitos com sinal e texto em inglês, como “+1 Life”, “−1 Life”, “−2 Lives” e “+1 Sponsorship”. Omita efeitos iguais a zero. Atualize os corações junto com o resultado. O patrocínio só muda no sucesso da segunda cena. Respeite as regras de consumo de itens já existentes. Se não houver nenhuma, mantenha os itens na mochila.

Centralize a resolução das escolhas em lógica testável. Limite a vida a 0–7 e respeite o fluxo de eliminação ao chegar a zero. Garanta que cliques repetidos, reabrir a mochila, voltar à tela ou restaurar a partida não sorteiem de novo a rodada nem reapliquem o resultado. Use a persistência existente. Ao concluir, conecte “Continue” ao próximo destino previsto no projeto. Se ainda não houver próxima fase, use o encerramento atual.

## 4. Direção visual e interação

Preserve a identidade das telas vizinhas. A passagem da Cornucópia para a noite deve ser perceptível mesmo antes de ler o título. Reaproveite o cenário da arena, com sombras azul-escuras e luz suave ao fundo. Mantenha a área atrás do texto escura e estável. Use o destaque quente já presente no jogo para a ação principal. Se houver ilustrações dos itens, use as bandagens ou o presente como ponto focal da respectiva cena.

- Mostre uma etapa por vez no mesmo espaço visual. Primeiro a decisão, depois as perguntas e por fim o resultado. Evite empilhar painéis e abrir um modal para cada etapa. Mantenha as ações em posição previsível e o texto legível em projeção.
- Exiba sempre 7 corações pixelados no canto superior direito durante a partida, inclusive nas perguntas, resultados e com a mochila aberta. Use sprite ou SVG com pixels nítidos, sem emoji. Com 5 vidas, mostre 5 preenchidos e 2 vazios com contorno visível. Anime brevemente apenas os corações alterados e respeite a preferência por movimento reduzido. Forneça um rótulo acessível como “5 of 7 lives”.
- Na parte inferior, mantenha um botão compacto com ícone e texto “Backpack”. Abra um painel de baixo para cima com a mochila selecionada e seus itens reais, em inglês. Antes da seleção, indique “No backpack yet”. Permita fechar pelo botão, por Escape ou por toque fora. Devolva o foco ao botão e mantenha pergunta, seleção e progresso intactos. O painel é para consulta.
- Reserve espaço para os controles fixos e as áreas seguras do celular. Empilhe as escolhas em telas estreitas. Garanta alvos de toque de pelo menos 44 px, foco visível e contraste suficiente. Não deixe o menu cobrir a última alternativa nem o botão de continuar.

## 5. Validação e entrega

Teste as seis linhas das tabelas, incluindo falha com 4/5, vários erros com uma única penalidade e recusa com 5/5. Confira também estes percursos.

- 8/10 mantém a regra anterior. 9/10 e 10/10 saem em segurança, inclusive com vida inicial abaixo de 7.
- 7 → 6 com mochila 2 → aceitou e acertou 5 → 7 vidas.
- 7 → 5 sem mochila 2 → aceitou e acertou 5 → 6 vidas e mais 1 ponto de patrocínio.
- 7 → 5 sem mochila 2 → recusou e acertou 5 → 3 vidas.
- Verifique vida zero, teto de 7, combinações sem regra, abertura da mochila na terceira questão e reentrada no resultado. Se houver vários jogadores, confira que a escolha e o dano de um não afetam os demais.

Execute os testes, lint e build disponíveis. Rode o jogo e inspecione decisão, pergunta longa, mochila aberta e resultado em celular e notebook, por exemplo 360×800 e 1366×768. Corrija cortes, sobreposições e regressões. Ao concluir, resuma os arquivos alterados, como reproduzir cada cena, verificações realizadas e eventuais limitações ou regras ainda sem definição.
