# A seção «Arquitetura» do relatório

Leia ao escrever a chave `architecture` de `<raiz>/docs/project.json`, depois de `references/landing.md`. O exemplo completo está em `assets/landing/example.json`.

## O que a seção mostra

- **02.01 Diagrama de componentes.** O mesmo sistema em dois desenhos, com um botão que troca de um para o outro: «Lógica» e «Técnica».
- **02.02 Repositórios e estratégia de delivery.** A mesma entrega contada de dois jeitos, com um botão igual: «Resumo» e «Detalhe».
  - «Resumo» mostra só o nome de cada repositório, o que passa de um para o outro e, dentro do ambiente alvo, cada serviço uma vez só, com o ícone e o nome.
  - «Detalhe» abre cada repositório: o que ele guarda, o que roda no pull request e no merge, e as peças do diagrama técnico que ele põe no ambiente.

Você escreve os dados uma vez só. O kit tira deles os dois diagramas e os dois jeitos de contar a entrega.

Em todos os desenhos, passar o mouse num bloco acende esse bloco e aqueles com quem ele fala, e as linhas acesas correm de quem começa a conversa para quem responde. Uma caixinha ao lado do bloco mostra o `text` dele. Passar o mouse numa linha acende essa linha e as duas pontas dela. O que conta a história é o sentido de cada linha e o rótulo dela: por isso os dois precisam estar certos.

## Os dois diagramas

| | `logical` | `technical` |
| --- | --- | --- |
| Diz | O que cada peça faz | Que serviço do ambiente alvo cada peça é, e que recurso |
| Para quem | Quem não conhece a plataforma | Quem vai construir e operar |
| Um bloco é | Uma capacidade: «Entrega e cache» | Um recurso: o serviço «CloudFront» e, embaixo, «distribuição do site» |
| Nome de ferramenta | Nenhum do projeto, nem em `name`, nem em `role`, nem nos rótulos. O que é de fora e todos conhecem pelo nome, como o GitHub, leva o nome | Os que os documentos fixaram |
| Quantos blocos | Menos: de 5 a 9. Junte o que faz a mesma coisa para quem usa | Um por recurso que atende um pedido ou guarda dados, até 14, contando os que estão fora do projeto |
| Molduras | Só `group`: o que é do projeto | As do ambiente: a nuvem, a região |

- **O lógico vem do técnico, mais simples.** Várias peças técnicas viram uma capacidade: as rotas e a função que as atende viram «API de atividade». O que é só encanamento (um certificado, um parâmetro, um papel de acesso) não aparece no lógico.
- **O técnico não inventa.** Um serviço entra com `service` quando o brief ou uma decisão o nomeia. O que os documentos descrevem sem nomear («um aviso por e-mail») entra com `icon` e com `role`, sem serviço.
- **Os dois contam a mesma história.** Uma conversa do técnico que atende um pedido ou move dados tem a sua no lógico, entre as capacidades que juntaram aquelas peças. A linha de uma peça que é só encanamento (o certificado que a distribuição usa) não tem par no lógico.
- **Parta do ponto 2 do mapa:** os blocos e os caminhos dele são a base do diagrama técnico. Com espaço, abra o que ele juntou num bloco só (um certificado, um orçamento).
- **O que entra quando há mais de 14.** Fica o que atende um pedido ou guarda dados. Sai primeiro o que só serve à entrega: o lugar do state, os papéis de deploy, os parâmetros com nomes de recursos. Isso se diz em `settings`, na entrega.
- **Desenhe o sistema pronto,** como o brief o descreve ao fim das entregas. O que o brief deixa para depois como opção ou trava (um firewall que só entra na última entrega) fica fora.
- **Uma peça que ninguém chama, mas alguém usa,** como um certificado ou uma chave, liga-se a quem a usa, com «usa».

## Formato

```json
"architecture": {
  "components": {
    "logical": {
      "lanes": [
        { "title": "Quem usa", "blocks": [{ "id": "person", "name": "Pessoa", "icon": "person", "role": "quem se inscreve", "external": true, "text": "…" }] },
        { "frame": "group", "title": "O projeto", "lanes": [{ "title": "Página", "blocks": [{ "id": "page", "name": "Página de inscrição", "icon": "page", "role": "o formulário", "text": "…" }] }] }
      ],
      "links": [{ "from": "person", "to": "page", "label": "abre" }]
    },
    "technical": {
      "provider": "aws",
      "lanes": [
        { "title": "Entrada", "blocks": [{ "id": "person", "name": "Pessoa", "icon": "person", "role": "navegador", "external": true, "text": "…" }] },
        { "frame": "cloud", "title": "AWS Cloud", "lanes": [{ "title": "Página", "blocks": [{ "id": "cdn", "service": "cloudfront", "name": "distribuição da página", "text": "…" }] }] }
      ],
      "links": [{ "from": "person", "to": "cdn", "label": "abre e envia" }]
    }
  },
  "delivery": {
    "target": { "name": "Conta da AWS", "text": "uma conta, só produção" },
    "repositories": [
      { "id": "infra", "name": "inscricoes-infra", "kind": "infra", "stack": "Terraform", "icon": "terraform", "visibility": "public", "text": "…",
        "settings": [{ "name": "No PR", "text": "faz o plan" }, { "name": "No merge", "text": "faz o apply" }], "creates": ["cdn"] }
    ],
    "links": [{ "from": "infra", "to": "target", "label": "cria" }]
  }
}
```

`architecture` é opcional para o kit: sem ela a seção não aparece. Para esta skill, todo relatório a leva, com os dois diagramas. `delivery` entra sempre que há ao menos um repositório que publica.

## Os campos de um diagrama

| Campo | O que leva | Limite |
| --- | --- | --- |
| `provider` | Só no técnico: o ambiente alvo. Hoje, `aws`. Em outro ambiente, tire o campo | Os que `list` mostra |
| `lanes` | As raias, da esquerda para a direita. Cada item é uma raia ou uma moldura | De 2 a 8 raias, contando as de dentro das molduras |
| raia: `title`, `blocks` | O nome da raia e os blocos dela, de cima para baixo | `title` até 20. De 1 a 4 blocos |
| moldura: `frame`, `title`, `lanes` | Uma caixa em volta de raias vizinhas: o tipo, o nome e as raias de dentro, que também podem ser molduras | `title` até 20. Até 2 níveis. Tipos em «As molduras» |
| `blocks[].id` | Um nome curto, sem espaços, que as linhas usam: `cdn` | Único no diagrama. `target` é reservado |
| `blocks[].name` | Sem `service`: o nome do bloco, que se entenda sozinho, porque é ele que aparece no «Resumo» da entrega: «Avisos». Com `service`: **o recurso**, em minúsculas, como «bucket privado das páginas» | Até 28 |
| `blocks[].icon` | O desenho do bloco, quando não há `service`. Um dos «ícones de bloco» de `list` | |
| `blocks[].service` | Só no técnico: o serviço do ambiente, pela chave do kit de ícones. Traz o ícone oficial, o nome e a cor dele. As chaves mais usadas saem em `list`; as outras, em `list aws <termo>` | No lugar de `icon` |
| `blocks[].role` | O que o bloco é, em poucas palavras. Aparece ao passar o mouse e, no técnico, sob o nome | Até 40. Obrigatório no técnico sem `service`; proibido com `service`; no lógico é opcional, mas escreva |
| `blocks[].text` | O que o bloco faz, em uma ou duas frases. Aparece ao passar o mouse | Até 220 |
| `blocks[].external` | `true` para o que está fora do projeto: quem usa, um serviço de terceiros. A borda fica tracejada | |
| `links[]` | As linhas, **na ordem em que as coisas acontecem**: o kit numera cada uma, de 1 em diante. `from` é quem começa a conversa, `to` é quem responde, `label` é o que a linha faz | `label` até 24. Uma linha por par |

## As regras do desenho

- **As raias andam da esquerda para a direita, na ordem em que o pedido anda.** Quem usa fica na primeira. O que é de fora e só é chamado fica na última.
- **A linha parte de quem começa a conversa:** «a função lê a tabela» é função → tabela. É nesse sentido que a linha corre quando acende: um `from` trocado com o `to` conta a história ao contrário.
- **A ordem das linhas é a ordem em que as coisas acontecem.** O kit põe um número em cada linha, de 1 em diante, e é por eles que o leitor segue o desenho. Conte um caminho inteiro, do começo ao fim, antes de começar o próximo, a partir do uso mais comum do produto. Uma linha que não é passo de nenhum caminho, como um certificado que alguém usa, vai logo depois do passo que precisa dela. Os dois desenhos contam a mesma história, na mesma ordem. `check` devolve a sequência numerada: releia e veja se é a história do projeto.
- **Dois blocos da mesma raia só se ligam se forem vizinhos.** Senão a linha passaria por cima do bloco do meio: mude a ordem dos blocos.
- **Prefira até três blocos por raia.** Quatro cabem, mas o slide tem altura fixa e o desenho inteiro diminui para caber nele.
- **O rótulo é um verbo curto, e toda linha leva um:** «lê», «grava», «pede a página». É o rótulo que diz o que acontece ali. Com sete raias cabem umas 8 letras por linha entre duas raias; um rótulo maior quebra em duas ou três linhas. No técnico, um caminho de rota («/api/*») ou o nome de um evento também serve.
- **O script confere as regras, não a aparência,** e você não precisa ver o desenho: quem o abre no navegador é o dono. Se ele disser que um rótulo ficou em cima de um bloco, encurte o rótulo. Se disser que o desenho embolou, mude a ordem das raias ou tire um bloco. Nunca mude o kit.

## As molduras

Uma moldura é uma caixa em volta de raias vizinhas, com o nome no canto. Ela envolve raias inteiras: o que fica fora dela vai em outra raia.

| `frame` | Onde | Para quê |
| --- | --- | --- |
| `group` | Nos dois diagramas | Uma fronteira sem dono técnico: «O projeto» |
| `cloud` | Técnico, AWS | Tudo o que mora na conta: «AWS Cloud» |
| `region` | Técnico, AWS | O que é de uma região: «Região sa-east-1» |
| `account` | Técnico, AWS | Uma conta, quando há mais de uma |
| `vpc` | Técnico, AWS | Uma rede, quando o projeto tem uma |

- Quem usa e o que é de terceiros ficam **fora** de `cloud`.
- Os serviços que não são de uma região (Route 53, CloudFront, IAM, Budgets) ficam numa raia dentro de `cloud` e **fora** de `region`. Um recurso de outra região também fica fora, e diz a região no `name`: «certificado, em us-east-1».
- Uma conta só, uma região só: `cloud` e, dentro dela, `region`. Não desenhe `account` nem `vpc` que os documentos não fixaram.
- São dois níveis no máximo. Quando o projeto tem uma rede, desenhe `cloud` e, dentro dela, `vpc`, e leve a região para o nome da nuvem: «AWS Cloud, sa-east-1».

## O diagrama técnico na AWS

A skill traz o kit de ícones oficiais de arquitetura da AWS, com 304 serviços. Você nunca desenha um ícone nem escolhe uma cor: escreve a chave do serviço, e o kit põe o ícone oficial, o nome curto e a cor da categoria.

- Rode `list`: a linha «provider aws: serviços mais usados» traz as chaves que quase todo projeto usa, com o nome que aparece no bloco, como `parameter-store (Parameter Store)`.
- **O serviço não está nessa linha:** procure com `list aws <termo>`, pelo nome que a AWS dá, em inglês: `list aws kafka` responde `msk (MSK)`, e `list aws queue` responde `sqs (SQS)`. Se você errar a chave, o `check` sugere as parecidas.
- **O serviço não existe no kit:** use `icon` e escreva o serviço em `role`. Isso é raro: confira o nome antes.
- **Uma parte de um serviço que se desenha como bloco próprio** tem chave própria quando é comum: `parameter-store` e `scheduler` levam o ícone do serviço a que pertencem (Systems Manager, EventBridge) e o nome deles. Outra parte qualquer se procura pelo serviço: um alarme é `cloudwatch`, e o `name` diz que é um alarme.
- **O bloco mostra o serviço em cima e o recurso embaixo.** Por isso `name` é o recurso, e duas funções Lambda são dois blocos com nomes diferentes: «função da API» e «função coletora». No «Resumo» da entrega as duas viram um «Lambda» só, e os dois recursos aparecem ao passar o mouse.
- **Outro ambiente, que não a AWS:** tire `provider`, dê `icon` e `role` a todos os blocos e use só molduras `group`.

## A entrega

Sai do `repos.yaml` e do que o discovery decidiu sobre quem publica o quê (os pontos 3 e 4 do mapa, no passo 4 da skill): os mesmos repositórios, com os mesmos nomes e na mesma ordem.

| Campo | O que leva | Limite |
| --- | --- | --- |
| `target.name`, `target.text` | O ambiente onde o projeto roda, e uma linha sobre ele: «Conta da AWS», «uma conta só, em produção» | 28 e 48 |
| `repositories` | O principal, se ele só guarda documentos, e depois os outros **na ordem em que são entregues**. Com mais de cinco, junte numa entrada só os que nascem do mesmo template e publicam do mesmo jeito: o `name` diz quantos e de que tipo («3 funções Lambda»), e o `text` traz os nomes | De 1 a 5 |
| `repositories[].id`, `name` | Um nome curto para as linhas, e o nome do repositório | `name` até 28 |
| `repositories[].kind` | `principal`, `app`, `infra` ou `lib`. `principal` é o que só guarda documentos e organiza os outros. Num projeto de um repositório só, ele leva o `kind` do código que guarda: `app` | Um `principal` só |
| `repositories[].stack`, `icon` | A ferramenta principal, e o logotipo dela (os «logotipos» de `list`) | `stack` até 16. Os dois são opcionais |
| `repositories[].visibility` | `public` ou `private`. Opcional | |
| `repositories[].text` | O que o repositório guarda e faz | Até 150 |
| `repositories[].settings` | O que na configuração dele pesa na entrega. Cada item tem `name` (quando ou onde: «No PR», «No merge», «Na AWS», «Versões») e `text` (o que acontece) | Até 4. `name` até 10, `text` até 64 |
| `repositories[].creates` | Os `id` dos blocos do diagrama técnico que este repositório **cria** | Sem o técnico, os do lógico |
| `repositories[].content` | Os `id` dos blocos cujo **código ou arquivos** são deste repositório, mesmo que outro os publique | |
| `links` | O que passa de um repositório a outro (`from`, `to`, `label`): um pacote, um ponteiro, os nomes dos recursos. A linha vai **de quem produz para quem recebe**: o pacote sai de quem o gera. `"to": "target"` é a linha de quem publica no ambiente. Linhas que saem do mesmo repositório com o mesmo rótulo o dizem uma vez só, perto dele | `label` até 24 caracteres. Com até 14, o rótulo fica numa linha só; maior, quebra em duas |

- **`settings` só leva o que os documentos fixaram:** o que roda no pull request, o que roda no merge, como o pipeline entra no ambiente alvo, de onde vêm as versões. Proteção de branch ou aprovação que ninguém decidiu não se escreve.
- Um repositório com `"to": "target"` precisa de `creates` ou de `content`.
- **O «Resumo» sai de `creates` e de `content`:** os serviços que ele mostra no ambiente alvo são os dos blocos que algum repositório cria ou preenche. Um bloco que nenhum repositório cita não aparece lá. Por isso liste em `creates` tudo o que o repositório de infra cria.
- **No «Resumo», os rótulos das linhas contam a estratégia sozinhos.** Escreva-os para quem não vai abrir o «Detalhe»: «pacote com versão», «cria e publica», «publica o site».
- Número de conta e segredo ficam fora, como no resto do relatório. Um repositório privado entra pelo nome, com `visibility: private`; o endereço dele não entra.
- Uma peça criada à mão, num painel, não é de nenhum repositório e não aparece na entrega. Diga-a no `settings` do repositório que depende dela, com o `name` «À mão».

## O que o script confere

Cada erro diz o campo e o que ele espera. Além dos limites: `id` repetido, linha entre blocos que não existem ou do bloco para ele mesmo, linha repetida, `service` que o kit de ícones não tem (com as chaves parecidas), num diagrama sem `provider` ou no lógico, moldura que o diagrama não aceita e bloco citado em `creates` ou `content` que não está no diagrama. A chave `paths`, de uma versão anterior do kit, não existe mais: tire-a de um `project.json` antigo. Avisa, sem recusar, quando num diagrama duas linhas ou mais têm duas raias ou mais entre as pontas (contadas sem as molduras): o desenho embola, e o aviso diz os números das linhas, para você aproximar os blocos que conversam, trocando a ordem das raias ou mudando um bloco de raia.
