# Contrato proposto para a primeira versão

Estas escolhas completam lacunas do Canva e podem ser revistas pela professora. Centralize a regra no servidor e o conteúdo narrativo em dados TypeScript.

- Uma turma tem três participantes predefinidos. Cada um entra por código individual. Uma nova sessão nasce com os atributos iniciais. Reabrir a turma existente recupera todos os estados.
- Depois da introdução, a ordem das estações é livre. Recuar ou treinar sozinho resolve o encontro sem bônus. Aceitar o desafio abre a atividade. A professora pode aprovar a resposta escrita ou registrar aprovação oral. Devolver para correção mantém as respostas e reabre a edição.
- Ao aprovar, registrar resultado e recompensa na mesma transação. Um bônus por sessão, participante e encontro. O gráfico deve acomodar valores acima de 3. Uma estação concluída mostra o resultado anterior ao ser revisitada.
- Reabrir um encontro no painel desfaz a recompensa vigente, conserva histórico e permite uma nova decisão. Uma nova aprovação pode restabelecer o bônus uma vez. Uma aprovação antiga ou repetida não pode valer para uma nova tentativa.
- Next informa estações pendentes e pede confirmação se houver alguma. Na saída, o convite é individual para Kethelem e Wagner. Registre a escolha e pare no limite conhecido da história. Mantenha a atividade de possessivos catalogada até a autora definir a associação entre variantes. Sthefanie recebe uma pausa narrativa.
- Interface do aluno e diálogos em inglês. Painel da professora em português. A professora acompanha três celulares pelo computador. O painel e o aluno em espera atualizam automaticamente; polling simples é suficiente.
- Base sugerida para repositório vazio: React + TypeScript + Vite, Node + Express e SQLite. No modo de aula, um processo HTTP serve frontend e API por uma única origem. O banco persiste após reinício. Em projeto existente, aproveite a base compatível.
- O servidor deriva a identidade do participante da sessão autenticada e valida escolhas, transições e operações da professora. Mantenha segredos fora do Git e dos arquivos públicos. Use dados locais da turma nos testes.
