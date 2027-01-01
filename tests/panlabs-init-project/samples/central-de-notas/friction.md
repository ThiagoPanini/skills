# Atritos ao rodar a `panlabs-init-project` no projeto «Central de Notas»

Rodada de 2026-12-31. Passos 1 a 6, com os cortes do teste: pesquisa sem subagentes, sem página de arquitetura, sem ADR, sem `AGENTS.md`, sem passos 7 e 8.

## Onde a skill não foi clara

1. `SKILL.md`, passo 1, o bloco de `bash`. `git rev-parse --show-toplevel` numa pasta dentro de outro repositório aponta para o repositório de fora. A `.discovery` e a linha de exclusão iriam para o lugar errado. O texto não prevê isso. Usei a `<raiz>` à mão e pulei o git.
2. `SKILL.md`, passo 2, «de onde vêm as peças prontas». O pedido diz «módulos do time de plataforma», sem endereço nem lista. Não sei se isso conta como respondido. Perguntei a lista.
3. `SKILL.md`, passo 6, campo `owner` do `repos.yaml`. Sem remoto, o nome «sai do pedido». O pedido não traz nome. Escrevi `a-confirmar` e anotei como pendência. Nenhum script confere o `repos.yaml`.
4. `SKILL.md`, passo 4, ponto 5. Para e-mail que chega não há trava: o SES cobra cada um. O texto pede a conta «com e sem as proteções», mas não diz como tratar uma proteção que é um alarme e um passo à mão. Supus «alguém desliga a regra no mesmo dia». O cenário depende desse palpite.
5. `SKILL.md`, passo 3, e `landing-cost.md`. As páginas de preço da AWS não mostram sa-east-1 numa busca simples. A skill não cita as listas de preço oficiais em JSON (`pricing.us-east-1.amazonaws.com/offers/v1.0/aws/<serviço>/current/sa-east-1/index.json`). Foi o que deu preço verificado. Vale pôr no guia.
6. `landing-architecture.md`, «As molduras». `vpc` é uma moldura, mas o limite é de 2 níveis, e o guia manda `cloud` com `region` dentro. Não cabe `cloud > region > vpc`. Fiz `cloud > vpc` e pus a região no título.
7. `landing-architecture.md` contra `landing-cost.md`. Os endpoints de rede são 36% da conta. Para o custo aparecer dentro da moldura, precisam ser um bloco do diagrama técnico. O guia do diagrama diz que o bloco é o que atende um pedido ou guarda dados. Um endpoint é encanamento. Pus o bloco assim mesmo.
8. `landing-architecture.md`, «De 1 a 5» repositórios. Com 5, o slide 8 passa do quadro: o quarto repositório fica cortado atrás da barra de navegação. No slide 9, os cartões cabem, mas a moldura passa por baixo da barra. O `check` e o `build` dizem `0 erros`. Encurtar o texto do ambiente e tirar uma linha não resolveu o slide 8.
9. `landing-architecture.md`, linhas da entrega. O `infra` passa «nomes» a três repositórios. Só a linha para o vizinho leva rótulo. As outras duas viram arcos sem nome atrás das caixas. O guia não avisa.
10. `landing-cost.md`, «`block` herda o nome e o ícone». Não diz que a lista do 03.02 mostra só o nome do serviço. Com três buckets, saem três linhas «S3», sem como saber qual é qual. `name` e `sub` só valem com `id`, que põe o item fora da moldura.
11. `landing-cost.md`, ordem dos `items`. O 03.01 ordena por preço. O 03.02 segue a ordem do JSON. O guia não diz. Reordenei à mão.
12. `landing-cost.md`, proteções no 03.02. O guia não diz o que acende em cada parada. Na «Enxurrada barrada», o alarme de que a nota fala fica apagado. «E-mail bruto some em 90 dias» e «Logs guardados por 30 dias» ficam acesos, e também no «Volume triplicado». Parece que acende quem segura um item que mudou de valor, e que a planejada nunca acende. Não li o kit para confirmar.
13. `landing-cost.md`, `limit.note`. O guia diz que leva «o que o teto faz e o que não faz». Não vi esse texto em nenhuma foto, nem no site nem nos slides. O guia não diz onde aparece.
14. `landing-cost.md`, preço não verificado. Não há campo para a marca. Só dá para escrever «(não verificado)» dentro de `how` e `free`, que aparecem com o mouse em cima. O bloco mostra «free tier» com a mesma certeza, verificado ou não.
15. `SKILL.md`, «O setup ... ainda não foi escrito», contra a primeira tela do relatório, que promete «Setup agêntico: configuração mono ou multi-repo» como saída. Quem lê vai procurar isso e não vai achar.

## Erros do script que eu não entendi de primeira

Nenhum. O `check` passou com `0 erros` na primeira vez. O único aviso foi «sem logotipo, saem as iniciais: FastAPI, PostgreSQL», e é claro.

## O que eu decidi sozinho

A folha de respostas não cobria estes pontos.

- decidido sozinho: API em contêiner, e não em função (cerca de US$ 61 a mais por mês, mas usa o módulo pronto).
- decidido sozinho: o MVP lê só NF-e. NFS-e e CT-e ficam guardados como «não lido».
- decidido sozinho: a TI encaminha a caixa antiga para o endereço novo.
- decidido sozinho: a tela fica aberta na internet, com login.
- decidido sozinho: a função leitora é um deploy, então ganha repositório próprio. A API é dona das tabelas.
- decidido sozinho: sem NAT, três endpoints numa zona, token conferido no ALB, banco acessado por IAM.
- decidido sozinho: GitHub Actions com OIDC, nomes no Parameter Store, FastAPI, TypeScript e Vite.
- decidido sozinho: e-mail bruto apagado em 90 dias, logs por 30 dias, aviso de orçamento em US$ 140.
- decidido sozinho: suposições da conta (mês de 730 horas, 0,1 LCU, e-mail de 250 KB, XML de 20 KB, 2 IPs públicos).
- decidido sozinho: cenários de abuso (20 mil e 200 mil e-mails de 2 MB).
- decidido sozinho: três entregas de duas semanas cada.
- decidido sozinho: nome «Central de Notas» e sem o campo `repository`, porque os repositórios são privados.

## O que não coube

- A alternativa mais barata (API em função, perto de US$ 65) não tem campo na seção de custo. Ficou só no brief.
- «Se a VPC já tiver os endpoints, a conta cai para perto de US$ 81» também não tem campo. É a informação de FinOps mais útil deste projeto.
- No diagrama técnico, com o teto de 14 blocos: fila de mortas, endpoint de gateway do S3, Secrets Manager, ECR, CloudWatch, Parameter Store, orçamento e alarme.
- Nas proteções, com o teto de 6: a regra de recebimento só para o endereço das notas e o limite de 40 MB por e-mail.
- Nos desafios: a enxurrada de e-mail ficou fora, para os textos caberem (4 desafios, e não 5). Ela aparece no custo.
- Na stack: S3, SQS, CloudFront, ALB e Vite.

## O que achei estranho no relatório

Olhei o site (1440 px e uma foto em 390 px do custo) e os slides 2, 4 a 13. Não testei o mouse em cima, cliques nem animação.

### Abertura e primeira tela

- A abertura está boa. O pedido cabe inteiro.
- O vídeo de fundo mostra texto legível em inglês de outro produto («RID-10142», «Promo codes», «Surge»). Num relatório de financeiro, confunde.
- O «Sai» promete o setup agêntico, que a skill ainda não faz.

### Visão geral

- Frase, dores e desafios se leem bem. Os picos 3, 3, 2 e 2 fazem sentido.
- FastAPI e PostgreSQL saem como «Fa» e «Po», e parecem um erro. Cognito, SES e Fargate repetem o logotipo da AWS.

### Arquitetura

- Lógica: os rótulos 1, 5, 6 e 10 se apertam na borda da moldura, e a linha 10 cruza a 1. A «Tela» não tem linha de saída, então não se vê que ela chama a API.
- Técnica: 16 linhas embolam. As linhas 4, 5, 11 e 12 atravessam várias raias. Troquei a ordem dos blocos na raia privada e melhorou um pouco.
- Entrega, no site: os dois arcos sem rótulo parecem sobra de desenho.
- Entrega, no slide 8: o quarto repositório fica cortado. É o pior defeito que vi. No slide 9 só a moldura passa da barra.

### Custos e FinOps

As duas partes contam a história certa só em parte.

- 03.01 mostra bem que quatro peças fixas (PrivateLink, ALB, RDS, Fargate) são quase 98% da conta. Mas não diz que são fixas, nem por que os endpoints existem. A nota que diz isso só aparece no 03.02.
- 03.01: «sem proteção ainda» no SES é honesto e útil. Já PrivateLink e ALB, as duas maiores peças, não têm marca nenhuma. Não dá para saber se estão seguras ou soltas.
- 03.02: a melhor parte. As duas enxurradas mostram o risco real (de US$ 127 para US$ 309).
- 03.02: três linhas «S3» sem nome. Não dá para saber que a de US$ 17,82 é o bucket de entrada.
- 03.02: as proteções acesas levam a ler o contrário do que a nota diz (item 12 acima).
- 03.02: «Enxurrada barrada» parece conta firme, mas depende do meu palpite de reação em um dia.
- O modelo de dados não deixa dizer: comparação com outra arquitetura, economia que depende de uma resposta, custo fixo contra custo por uso, proteção que é um passo à mão e preço não verificado.
- O pico do fechamento (2 mil notas num dia) só cabe numa frase, porque a conta é por mês.
- Nos slides 11 e 12 nada é cortado, mas o 11 perde a descrição das proteções.

### Rodapé e slide final

Nada estranho.

## O que não verifiquei

- Free tier de Lambda, SQS e CloudFront.
- Preço de logs, ECR, Secrets Manager, NAT gateway, alarmes, AWS Budgets e Parameter Store.
- Se o SES cobra um e-mail recusado (acima de 40 MB ou para outro endereço).
- Se o ALB aceita o token de usuário do Cognito vindo da tela, com CORS. A página da AWS apresenta o recurso para serviço a serviço.
- O que os módulos do time de plataforma aceitam e se a VPC já tem endpoints.
- Versões da stack (FastAPI, React, Vite) e a criação do primeiro usuário do banco por IAM.
- Se a conta nova entra no free tier por créditos. A conta não usa créditos.
