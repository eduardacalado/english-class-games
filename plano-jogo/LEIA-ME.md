# Jogo de inglês • plano de implementação em React

Extraia a pasta `plano-jogo/` na raiz do repositório que o Codex vai editar. Mantenha os arquivos no Git junto com a implementação. Anexe o PDF em `referencias/apresentacao.pdf` e coloque os PNGs que já possui em `referencias/assets/`, ambos na raiz do repositório. O link do Canva está em ROTEIRO.md.

## Como começar cada conversa
Cole este pedido no Codex, inclusive na primeira sessão:

> Abra plano-jogo/ESTADO.md. Execute a etapa indicada em “Retomar em”, lendo apenas o arquivo dessa etapa, as referências que ele indica e as instruções aplicáveis do repositório. Confira o estado real do código e o diff antes de editar. Implemente, crie e execute os testes unitários da etapa, rode a verificação indicada e atualize ESTADO.md com resultado, evidência e próxima ação. Encerre ao concluir a etapa. Se precisar parar antes, registre onde retomar e o que falta verificar. Preserve o trabalho que já existir.

Ao terminar, confira o diff e mantenha o código e a atualização de estado na mesma revisão. Abra um chat novo para a próxima etapa usando o mesmo pedido. Se trocar de máquina ou worktree, leve também as alterações de código. Um resumo sem o código correspondente não permite retomar.

## Testes e aceite em cada etapa

Crie testes unitários para o comportamento adicionado ou alterado e mantenha-os no repositório junto com a implementação. Execute `npm test` e a verificação de aceite da etapa antes de marcá-la como concluída. Acrescente testes de integração quando o cenário depender de componentes combinados, como API e banco. Em uma etapa exclusivamente documental ou visual, registre as verificações aplicáveis e a ausência de código novo a testar.

No checkpoint, registre os arquivos de teste, o comando executado e o resultado real. Se houver falhas, registre o cenário e o ponto exato de retomada.

## Organização
- ESTADO.md é o ponto de entrada operacional. Mantenha-o curto. Guarde o histórico anterior no Git.
- ROTEIRO.md contém os fatos observados no Canva. REGRAS.md contém as decisões propostas para a versão web. Corrija o arquivo de origem quando a professora mudar uma regra.
- etapas/ contém unidades de trabalho sequenciais. Uma etapa pode ocupar mais de uma conversa. Use os critérios de aceite para decidir quando avançar.
- Havendo pouco contexto disponível, finalize a menor parte verificável e deixe um checkpoint. Ao retomar, inspecione apenas os arquivos citados e a área afetada. Evite abrir o PDF inteiro depois do inventário.
- Use uma conversa de implementação por vez no mesmo checkout. O pacote foi pensado para várias sessões ao longo do tempo e dispensa agentes simultâneos.
