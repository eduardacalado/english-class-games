# 12 • The Next Day

## Fluxo

1. O sobrevivente da Primeira Noite chega ao amanhecer da Arena com a vida registrada. Alunos que já estavam no encerramento com vida podem entrar pela ação **Continue to The Next Day**.
2. O servidor sorteia um MUTT por aluno. Após a animação de suspense, **Start combat** inicia a primeira rodada. Os três adversários têm sete pontos de vida e usam o mesmo conjunto de regras.
3. Cada rodada apresenta três perguntas do banco existente, privilegiando perguntas inéditas no combate. Cada pergunta tem um prazo de dez segundos registrado no servidor. Quando o prazo vence, a pergunta conta como erro. A pergunta seguinte ganha seu próprio prazo ao ser disponibilizada.
4. Três acertos tiram um ponto de vida do MUTT. Qualquer combinação de erros tira um ponto de vida do aluno. O servidor registra o dano ao fechar a rodada. **Next round** inicia a seguinte após a exibição do resultado.
5. Quando o MUTT chega a zero, **Continue** leva ao encerramento com a vida restante do aluno. Quando o aluno chega a zero, a fase exibe a eliminação e encerra os controles de combate.

## Persistência e aceite

- O SQLite guarda o adversário, as vidas, as rodadas, as perguntas, as respostas, o prazo absoluto e o resultado. A limpeza de progresso já usada pela professora elimina esse registro junto com a entrada da Arena.
- Conferir os três sorteios, a vida inicial, o prazo absoluto, o descarte de respostas antigas e os resultados de zero a três acertos. Exercitar retomada, isolamento, vitória, eliminação, teclado e telas estreitas com dados de teste.
- A partir de **Start combat**, o HUD mostra a mochila no cabeçalho e a vida em barras no topo. Em desktop, o painel de perguntas e o MUTT ocupam lados opostos. Em telas estreitas, o painel de perguntas vem antes da arte do MUTT.

## Artes

O ImageGen produziu os arquivos em `public/next-day/`. As três referências fornecidas em JPEG foram usadas como alvo de edição para `squirrels.png`, `pink-birds.png` e `porcupine.png`, com transparência alfa verificada. O cenário `dawn.webp` e os retratos `district-4.webp`, `district-7.webp` e `district-9.webp` foram criados para a fase.

A variação transparente `pink-bird-flight.webp` (760 × 507) foi gerada com ImageGen a partir do pássaro do projeto. A composição do bando combina a variação em voo com a arte original.

<details>
<summary>Prompts das artes</summary>

- **Pink Birds em voo.** Use o pássaro vermelho da imagem enviada como referência de espécie e plumagem. Crie uma variação isolada desse íbis escarlate em voo, visto de perfil voltado para a esquerda, asas amplamente abertas, bico curvo e pés visíveis, com luz cinematográfica dourada e leve contraluz na plumagem. Enquadre o animal inteiro com margem em todas as bordas. Fundo com transparência alfa real. Sem árvores, sombra projetada, texto ou elementos de interface.
- **Recortes.** Edite a imagem enviada, que é o alvo da edição. Remova o fundo preto e produza transparência alfa real. Preserve fielmente o animal, o enquadramento inteiro, a pose, as cores, as texturas e as silhuetas finas de pelos, penas ou espinhos. Preserve olhos e áreas naturalmente escuras do próprio animal. Sem chão, sombras externas, texto ou novos elementos.
- **Amanhecer.** Fundo panorâmico cinematográfico 16:9, amanhecer numa floresta de coníferas, trilha vazia, névoa baixa e feixes dourados suaves entre árvores de grande porte. Atmosfera tensa, cores quentes no horizonte e sombras azuladas e frias no primeiro plano. Plano geral fotorealista para uma cena interativa ficcional, com áreas mais escuras e pouco detalhadas atrás dos controles. Sem pessoas, animais, armas, letras, logotipos ou interface.
- **Distrito 4.** Retrato quadrado fotorrealista para o avatar de um tributo fictício de um jogo educativo de sobrevivência. Ombros e rosto, olhando à frente, expressão decidida, floresta desfocada ao amanhecer, luz dourada lateral suave, estilo cinematográfico, original. Sem arma, sangue, letras ou símbolos. Personagem: uma jovem de cabelos castanhos ondulados presos, jaqueta escura com um detalhe azul-petróleo.
- **Distrito 7.** Retrato quadrado fotorrealista para o avatar de um tributo fictício de um jogo educativo de sobrevivência. Ombros e rosto, olhando à frente, expressão decidida, floresta desfocada ao amanhecer, luz dourada lateral suave, estilo cinematográfico, original. Sem arma, sangue, letras ou símbolos. Personagem: uma jovem de cabelos escuros curtos, jaqueta escura com um detalhe verde-musgo.
- **Distrito 9.** Retrato quadrado fotorrealista para o avatar de um tributo fictício de um jogo educativo de sobrevivência. Ombros e rosto, olhando à frente, expressão decidida, floresta desfocada ao amanhecer, luz dourada lateral suave, estilo cinematográfico, original. Sem arma, sangue, letras ou símbolos. Personagem: um jovem de cabelos castanhos curtos, jaqueta escura com um detalhe ocre.

</details>
