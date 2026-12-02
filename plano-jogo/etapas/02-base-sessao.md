# 02 • Criar a base, a turma e o acesso

## Contexto mínimo
REGRAS.md e comandos existentes no repo.

## Implementação
Configure frontend, API relativa e banco persistente. Modele turma, participante, credencial, progresso, tentativas, recompensas e histórico conforme necessários. Entregue login da professora, criação e retomada de sessão, três códigos individuais e entrada do aluno. Gere configuração de exemplo para uso local. Registre scripts reais no README do projeto.

## Verificação de aceite
Execute `npm test` para cobrir o armazenamento de turmas, o rollback de matrícula e o acesso e a persistência via API.

Crie uma turma, entre com dois códigos em clientes separados e reinicie o servidor. As identidades permanecem corretas. Código inválido é rejeitado e aluno não acessa a rota administrativa. Uma segunda turma preserva a primeira.

## Entrega da sessão
Atualize ../ESTADO.md com arquivos, verificação executada e próximo ponto de entrada. A etapa seguinte é 03-ficha-sala.md.
