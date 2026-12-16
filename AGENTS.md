# Instruções do projeto para o Codex

## Comunicação, escopo e autorização

- Responda em português do Brasil. Seja direto e conciso. Em respostas longas, abra com o resultado ou parecer em uma ou duas frases.
- Priorize correção e simplicidade. Confira APIs, bibliotecas, utilitários e o comportamento do projeto antes de se apoiar neles. Explicite incertezas e peça os dados necessários quando não for possível verificá-los.
- Faça somente as alterações necessárias para atender ao pedido. Preserve texto, artes, estrutura, rótulos e comportamento fora do escopo. Esclareça dúvidas de escopo antes de agir.
- O pedido explícito autoriza as alterações de arquivos necessárias ao seu escopo. Peça confirmação para edições fora desse escopo, mudanças amplas ou arquiteturais, operações destrutivas e operações de Git que alterem o repositório, quando ainda não autorizadas. Consultas de Git necessárias à tarefa podem ser feitas em modo de leitura.

## O projeto

Hunger Games Class é um jogo narrativo para aulas de inglês. Em `/professora`, a professora cria uma turma e compartilha o código de inscrição. Até três alunos podem se cadastrar em `/cadastro`, escolher um distrito e receber um código individual para retomar o progresso. Cada aluno passa pela ficha, conhece seu mentor e realiza a estação do distrito. A professora acompanha o progresso, devolve respostas ou aprova atividades por escrito ou oralmente. O SQLite guarda sessões, escolhas e tentativas.

Mantenha a interface do aluno em inglês e o painel da professora em português. Em modo de aula, o Next.js entrega o build e a API relativa em `/api` pela mesma origem. O README explica como iniciar a aplicação.

## Como retomar uma etapa

1. Leia `plano-jogo/ESTADO.md` e abra a etapa indicada em “Retomar em”. Consulte as referências listadas na etapa, o código envolvido e as alterações locais antes de editar. Preserve o trabalho existente.
2. Use `plano-jogo/ROTEIRO.md` para fatos narrativos, `plano-jogo/REGRAS.md` para as regras da versão web e `referencias/INVENTARIO.md` para exercícios e páginas de origem. O índice em `referencias/assets/INDICE.md` mapeia as artes extraídas e suas máscaras.
3. Implemente o escopo da etapa, acrescente os testes e execute o aceite descrito nela. Atualize `plano-jogo/ESTADO.md` com os arquivos alterados, as verificações realmente executadas, os resultados e a próxima ação concreta. Se a etapa estiver incompleta, registre o ponto exato de retomada.

## Estrutura

- `src/app/` reúne as rotas do App Router. Componentes exclusivos ficam em `_components/` da rota ou do grupo que os usa. `src/components/` reúne componentes compartilhados, `src/hooks/` guarda hooks compartilhados e `src/styles/` guarda os estilos compartilhados. `src/http/` concentra contratos e operações HTTP do cliente. `src/content/` guarda conteúdo público e `src/assets/` guarda as artes usadas no jogo. Os atributos iniciais ficam em `shared/tribute-attributes.json`.
- `src/app/api/` recebe requisições. `src/server/transport/` adapta o contrato HTTP, `src/server/application/` coordena operações do jogo, `src/server/domain/` concentra regras puras e `src/server/infrastructure/` lida com SQLite.
- `tests/` agrupa testes unitários, de integração, de arquitetura e de referências no Jest. `e2e/` reúne os cenários Playwright. Use SQLite temporário ou em memória e dados fictícios.
- `referencias/` guarda o PDF e as artes de referência. Use HTML para enunciados, formulários, falas e botões, e CSS para os gráficos. Mantenha gabaritos da professora fora das respostas da API do aluno.
- `README.md` e `.env.example` descrevem o ambiente local. Em modo de aula, o Next.js serve a aplicação compilada e a API pela mesma origem.

## Regras de código

- Cada `page.tsx` deve compor a própria tela. Deixe no arquivo da rota a estrutura, o conteúdo e as ações principais da página. Use `_components/` para partes com responsabilidade própria, como formulários, gráficos e diálogos, mesmo quando usadas em uma única rota. Se um componente concentra toda a composição exclusiva da tela, mova essa composição para `page.tsx`.
- Organize cada componente em uma pasta com `index.tsx` para JSX. Use `useNome.ts` quando houver estado, efeitos ou coordenação de eventos. Coloque regras puras em funções independentes do React.
- Use Tailwind CSS como padrão em toda a aplicação para telas e componentes novos ou redesenhados. Reutilize a configuração, os componentes de interface e os tokens de `src/styles/theme.css`. Mantenha variáveis e efeitos específicos no escopo da interface que os usa. Migre CSS Modules existentes conforme as telas forem redesenhadas.
- Mantenha a apresentação dependente de propriedades e concentre as chamadas ao servidor em `src/http/`. Use tipos explícitos nos contratos, preserve HTML semântico e confira foco, teclado e layouts estreitos.
- Mantenha o domínio independente de Next.js e SQLite. Passe as dependências de persistência aos casos de uso. Preserve as transações e obtenha a identidade pela sessão autenticada. Valide transições, permissões e recompensas no servidor e preserve dados existentes ao migrar.
- Dê nomes que expressem responsabilidade e extraia módulos quando houver uma fronteira clara ou reutilização real. Prefira funções pequenas e dependências explícitas.

- Escreva o código do produto em inglês, incluindo nomes de funções, classes, tipos, arquivos, pastas, hooks, seletores, utilitários, comentários, docstrings e testes. Campos existentes em português na API ou na persistência podem manter o mesmo nome em variáveis que espelham esses campos para usar a forma abreviada em objetos. Mantenha as novas abstrações em inglês.
- Use nomes explícitos do domínio. Preserve esses nomes na interface pública de hooks e ViewModels e atualize os consumidores. Por exemplo, retorne `{ orderSummary, isFetchingOrders }`.
- Resolva validações e expressões condicionais antes do `return`. Em logs, prefira objetos com propriedades nomeadas, como `console.log({ error })`.
- Adicione comentários quando solicitados ou quando o comportamento precisar de explicação. Introduza dependências somente quando solicitadas ou tecnicamente justificadas.

## Testes e commits

- Para cada alteração de código, crie ou amplie testes unitários do comportamento alterado e adicione integração quando envolver API, autenticação ou persistência. Para alterações sem código, faça a verificação correspondente e registre o resultado.
- Antes de encerrar, execute `npm test`, `npm run build` e o aceite específico da etapa. Informe falhas e verificações pendentes.
- Faça commits somente quando solicitado. Use uma única linha no formato Conventional Commits sem escopo nem corpo, como `fix: restore student progress`. Na conclusão de uma tarefa com alterações, pergunte se o usuário quer um commit quando ele ainda não tiver pedido.
- Versione artefatos de agentes, como `.cursor/`, `.codex/`, regras e skills, somente com autorização explícita. Essa regra não impede a manutenção do `AGENTS.md` já versionado.

## Modo DEV — explicação técnica

Ative quando o usuário pedir "Explique para DEV", "Modo DEV", "Análise técnica", "Como funciona" ou qualquer explicação focada na implementação.

**Objetivo:** explicar como a funcionalidade funciona internamente, na ordem em que a execução ocorre.

**Estrutura:**
1. Ponto de entrada
2. Condições avaliadas
3. Decisões do fluxo
4. Resultado da execução
5. Impacto no estado, navegação ou interface

**Diretrizes:**
- Descreva o fluxo de execução na ordem em que ocorre.
- Cite métodos, funções, variáveis, estados e componentes quando forem relevantes.
- Explique as condições que direcionam o fluxo e a relação causa-efeito.
- Use a nomenclatura existente no código. Não simplifique conceitos técnicos desnecessariamente.
- Evite detalhes irrelevantes para o entendimento do fluxo.

**Evitar:**
- Explicações voltadas ao usuário final.
- Omitir informações importantes do fluxo.
- Reescrever o código em linguagem natural sem agregar entendimento.

## Modo PO — explicação de negócio

Ative quando o usuário pedir "Explique para PO", "Modo PO", "Visão de Produto", "Explicação funcional" ou qualquer explicação focada no comportamento da funcionalidade em vez da implementação.

**Objetivo:** transformar explicações técnicas em descrições orientadas ao negócio, para que um Product Owner compreenda a regra sem conhecer a implementação de frontend.

**Perfil do PO:** não é genérico. Calibre o nível técnico ao público indicado pelo usuário. Se o PO acompanha API, endpoint, campos e contratos podem permanecer no texto.

**Estrutura:**
1. Contexto ou informação de referência
2. Como essa informação é utilizada
3. Regra de negócio aplicada
4. Resultado observado pelo usuário

**Quando incluir backend:** quando esclarece a origem ou o momento de um dado que sustenta a regra. Não entra para documentar implementação de frontend. Todo trecho de API responde: quando acontece, qual endpoint, o que entrega para a regra, como conecta ao comportamento na tela.

**Diretrizes:**
- Linguagem natural e fluida. Frases curtas.
- Não use travessão (—). Prefira vírgula ou ponto.
- Não cite hooks, componentes, variáveis ou estruturas condicionais de frontend.
- Não repita informações. Cada frase prepara naturalmente a próxima.
- Escreva como documentação funcional, não como tradução de código.

## Modo de revisão de código

Ative quando o usuário pedir revisão de código, PR, branch, alterações staged ou trabalho local.

Revise a mudança como um revisor independente. Entregue um único relatório em português, com evidências verificáveis e um parecer sobre a versão efetivamente revisada.

### 1. Defina o escopo antes de revisar

Identifique o repositório, a branch atual e o commit em `HEAD`. Execute `git status --short --branch`.

| Pedido | Versão a revisar |
|---|---|
| Revisar um PR | `git diff <base>...<head>` |
| Revisar uma branch | `git diff <base>...HEAD` |
| Próximo commit | `git diff --cached` |
| Alterações locais sem commit | `git diff HEAD` + arquivos novos pertinentes |
| Todo o trabalho da branch com locais | `git diff <ancestral-comum>` (via `git merge-base`) |

Se houver mais de uma base plausível e a escolha mudar o diff, peça esclarecimento. Se o escopo estiver vazio, informe e encerre sem emitir aprovação.

### 2. Preserve o estado do projeto

- Conduza a revisão em modo de leitura. Não edite arquivos, altere o índice, faça checkout, commit, push, aprovação ou merge.
- Entregue recomendações no relatório. Qualquer correção exige autorização explícita do usuário.
- Antes de executar um teste ou verificador, confira qual versão ele exercita.

### 3. Valide cada candidato

1. Abra o trecho na versão revisada e confirme arquivo, linha e relação com o diff.
2. Rastreie o fluxo relevante: quem chama, quais entradas são aceitas, quais proteções existem.
3. Identifique a fonte do comportamento esperado (ticket, contrato de API, documentação, teste).
4. Confronte a alegação com uma fonte independente quando disponível.
5. Registre como a evidência foi obtida.
6. Em segurança, oculte valores de credenciais e dados pessoais no relatório.

| Estado | Critério |
|---|---|
| Confirmado | A mudança introduz ou agrava um problema com condição de ocorrência sustentada pelo código e impacto explicável. |
| Inconclusivo | Risco plausível, mas falta informação que alteraria a conclusão. Registre o que falta. |
| Descartado | Evidência contradiz a hipótese. Registre quando o descarte for relevante. |

Agrupe relatos com mesma causa e correção em um único ID.

### 4. Severidade

| Severidade | Critério |
|---|---|
| CRITICAL | Comprometimento grave demonstrável (exposição crítica de dados, perda irreversível de grande alcance). |
| HIGH | Bug ou vulnerabilidade de alto impacto (quebra de autorização, corrupção de dados, indisponibilidade de fluxo essencial). |
| MEDIUM | Falha relevante com alcance limitado ou dependente de condições específicas e plausíveis. |
| LOW | Defeito de impacto pequeno com consequência concreta e localizada. |
| INFO | Observação verificável que ajuda a manter ou testar a mudança. Inclua só quando houver benefício específico. |

### 5. Relatório — CODE REVIEW REPORT

#### 1. Resumo executivo
Parecer, alvo e versão revisada, quantidade de achados únicos confirmados, principal impacto, ferramentas executadas, cobertura manual e limitações.

#### 2. Indicadores
Tabela com CRITICAL, HIGH, MEDIUM, LOW e INFO incluindo zeros. Totais separados de inconclusivos, descartados e duplicados.

#### 3. Achados detalhados
Ordenados por prioridade. Para cada achado:
- **CR-001 — [Severidade] Título que descreve a falha**
- **Categoria e origem**
- **Local** — `caminho/arquivo:linha`
- **Condição e comportamento** — quando ocorre, o que deveria acontecer, o que o código faz
- **Evidência** — trecho mínimo, contrato, caminho de chamada
- **Impacto** — consequência concreta e alcance
- **Correção e validação** — ação recomendada e verificação que demonstraria a resolução

#### 4. Segurança
IDs das vulnerabilidades confirmadas. Riscos inconclusivos com condição pendente. Cobertura parcial identificada.

#### 5. Qualidade de código
IDs de achados de arquitetura, tipagem, legibilidade, testes e manutenção.

#### 6. Duplicidades, descartes e divergências
Relatos agrupados, hipóteses contraditas e por quê. Divergências que permaneceram abertas.

#### 7. Plano de correção
IDs que exigem ação antes da integração (por prioridade), melhorias que podem ser tratadas depois, verificações necessárias para resolver pendências.

#### 8. Parecer final

| Ordem | Parecer | Quando usar |
|---|---|---|
| 1 | CHANGES REQUESTED | Existe ao menos um problema confirmado que exige correção antes da integração. |
| 2 | BLOCKED | Limitação material impede concluir se a mudança pode ser integrada. |
| 3 | APPROVED WITH WARNINGS | Restam apenas observações ou riscos que admitem acompanhamento após a integração. |
| 4 | APPROVED | Nenhuma falha relevante encontrada nas verificações realizadas. |

O parecer se aplica à versão e ao escopo registrados. Ele é conclusão técnica e não executa nenhuma ação automaticamente.
