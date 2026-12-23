# Calculadora de Notas do IFCE

Simulador que estima quanto você precisa tirar para passar direto ou na Avaliação Final (AF). Os cálculos usam as notas e bonificações informadas no formulário e rodam no navegador.

[Abrir a calculadora](https://camilay3.github.io/calculadoraDeNotas/)

## Como usar

1. Preencha a primeira e a segunda nota. Os campos de nota aceitam valores de **0 a 10**.
2. Escolha o tipo de cálculo e preencha as notas adicionais que o formulário pedir.
3. Selecione a média desejada, quando disponível, e marque as bonificações que quer simular.
4. Clique em **Calcular**. A tela mostra os parâmetros da simulação, as médias disponíveis e o resultado.
5. Clique em **Calcular** novamente depois de alterar os dados. Use **Limpar** para recomeçar.

| Tipo de cálculo | Notas obrigatórias | O que o resultado mostra |
| --- | --- | --- |
| **Quarta prova** | Primeira, segunda e terceira | Quanto você precisa tirar na quarta prova para atingir a média escolhida. |
| **N2** | Primeira e segunda | Qual média você precisa alcançar na segunda etapa para atingir a média escolhida. |
| **AF** | As quatro notas | Se a média permite passar direto, se você tem direito à AF e qual nota precisa tirar nela. |

Nos modos **Quarta prova** e **N2**, você pode escolher entre **Padrão (7)**, **Conceito B (6)** e **Conceito C (5)**. O modo **AF** usa média **7** para aprovação direta. O painel usa `??` quando uma média ainda não pode ser exibida.

## Regras do cálculo

A **N1** é a média das duas primeiras notas. A **N2** é a média da terceira e da quarta nota. Na média final, a N1 tem peso **2** e a N2 tem peso **3**.

```text
N1 = (primeira nota + segunda nota) / 2
N2 = (terceira nota + quarta nota) / 2
Média final = (2 × N1 + 3 × N2) / 5
```

O simulador exibe as médias e as notas necessárias com até uma casa decimal. Por exemplo, com **6** e **8** nas primeiras provas e **8** na terceira, uma nota **6** na quarta prova fecha a N2 em **7** e a média final em **7**.

### Bonificações

Você pode combinar as bonificações da N1 e da N2. Cada uma é aplicada antes do cálculo das médias e respeita o teto de **10 pontos por nota**.

- **Um ponto na menor nota da etapa.** Soma até um ponto à menor das duas notas. Uma etapa com notas **5** e **7** passa a ter **6** e **7**.
- **Um ponto na média da etapa.** Distribui até dois pontos entre as notas. A maior recebe até um ponto e a menor recebe o restante. Com notas **8** e **9,5**, o resultado é **9,5** e **10**.

### Avaliação Final

Com as quatro notas informadas, o simulador calcula a média antes da AF. A regra de referência para ter direito à AF é média **3**. Para quem precisa fazer a AF, a nota necessária é **10 − média final antes da AF**. Por exemplo, uma média **6** exige **4** na AF.

Se a nota necessária na quarta prova ou a média necessária na N2 passar de **10**, o simulador avalia cenários com **0** e **10** no valor que falta. O resultado pode mostrar a nota necessária na AF em cada cenário e o mínimo para ter direito a ela.

No modo **Quarta prova**, quando tirar **10** ainda deixa a média abaixo do necessário, a calculadora pode sugerir um bônus em uma prova anterior. A sugestão depende de haver espaço para somar o bônus sem a nota passar de **10**. Esse bônus depende do professor. O resultado é uma estimativa do desempenho acadêmico e pode divergir do Q-Acadêmico.

## Tecnologias

| Tecnologia | Uso no projeto |
| --- | --- |
| **Angular 18.2 e TypeScript 5.4** | Componentes da aplicação, navegação e regras de cálculo. |
| **Angular Forms e RxJS 7.8** | Formulário reativo, campos obrigatórios e validações que mudam com o tipo de cálculo. |
| **Taiga UI 4 e Tailwind CSS 3.4** | Campos, botões, dicas, estilos e layout responsivo. PostCSS e Autoprefixer processam o CSS. |
| **Jest 29** | Testes automatizados e cobertura, integrados ao Angular CLI por `@angular-builders/jest`. |
| **Node.js e npm** | Ambiente de desenvolvimento, dependências e execução dos scripts. |
| **GitHub Actions e GitHub Pages** | Automação de testes, compilação e hospedagem estática. |

O [componente da calculadora](src/app/components/calculadora/calculadora.component.ts) controla o formulário e prepara o resultado. A classe [`State`](src/app/classes/State.ts) guarda as notas da simulação e calcula médias, bonificações e cenários de AF. A rota [`/configurar`](src/app/app.routes.ts) tem apenas um botão para voltar ao simulador.

## Rodar localmente

Instale o Git e uma versão do Node.js compatível com o Angular 18.2, como o **Node.js 22**. O npm usa o Angular CLI instalado no projeto. [Compatibilidade do Angular](https://angular.dev/reference/versions)

```bash
git clone https://github.com/Camilay3/calculadoraDeNotas.git
cd calculadoraDeNotas
npm ci
npm start
```

Abra [`http://localhost:4200`](http://localhost:4200).

| Comando | O que faz |
| --- | --- |
| `npm run test -- --coverage` | Roda os testes e gera o relatório em `coverage/`. |
| `npm run build` | Gera os arquivos de produção em `dist/calculadora-de-notas/browser/`. |

## Pipelines do GitHub Actions

Os dois workflows baixam o código com `actions/checkout@v4`, configuram o **Node.js 18** com cache do npm via `actions/setup-node@v4` e instalam as dependências fixadas no `package-lock.json` com `npm ci`.

### Tests and Coverage

O workflow de [testes e cobertura](.github/workflows/test.yml) roda em pull requests com destino à branch `main`, em um runner `ubuntu-22.04`.

1. Executa `npm run test -- --coverage`. A suíte verifica o formulário, os cálculos, as bonificações e a apresentação dos resultados.
2. O [Jest](jest.config.js) exige cobertura global de **80%** em instruções, ramificações, funções e linhas. O relatório fica em `coverage/` no ambiente de execução e não é enviado como artefato.

O YAML declara três tentativas. As duas primeiras usam `continue-on-error: true`, e as duas últimas dependem de `failure()`. Como a primeira tentativa pode falhar com conclusão de sucesso, uma falha dos testes ou da cobertura pode deixar as próximas tentativas ignoradas e o job verde. [Contexto das etapas no GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#steps-context)

### Build and Deploy GH Pages

O workflow de [build e deploy](.github/workflows/deploy.yml) roda a cada push na branch `main`, em um runner `ubuntu-latest`. A execução é independente do workflow de testes.

1. Gera o build de produção com `npx ng build --configuration production`. O parâmetro `--base-href` aponta para o endereço do projeto no GitHub Pages, usado como base para carregar os arquivos.
2. Configura a identidade Git do bot `github-actions[bot]`.
3. Envia o conteúdo de `dist/calculadora-de-notas/browser/` para a branch `gh-pages` com `angular-cli-ghpages`. A etapa usa o `GITHUB_TOKEN` e a permissão `contents: write`. [Documentação do angular-cli-ghpages](https://github.com/angular-schule/angular-cli-ghpages/blob/main/README_standalone.md)

A etapa de deploy atualiza a branch. O GitHub documenta que commits enviados via `GITHUB_TOKEN` não disparam um novo build do Pages por si só. [Documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
