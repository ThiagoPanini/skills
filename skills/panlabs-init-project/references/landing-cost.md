# A seção «Custos e FinOps» do relatório

Leia ao escrever a chave `cost` de `<raiz>/docs/project.json`, depois de `references/landing.md` e de `references/landing-architecture.md`. O exemplo completo está em `assets/landing/example.json`.

## O que a seção mostra

- **03.01 O custo em cada peça.** Na AWS, a moldura da nuvem, como no diagrama técnico, com um bloco por coisa paga, do mais caro ao mais barato, e embaixo dela, em «Também na conta», o que se paga e não é da nuvem. Fora da AWS, uma moldura só, «O que entra na conta», com tudo dentro. Cada bloco traz o preço no mês esperado, ou «free tier» ou «sem custo», a fatia da conta e as marcas das proteções. Ao lado ficam o total, o teto e a lista das proteções. O mouse numa proteção acende o que ela protege; num bloco, abre uma caixinha com o consumo, o free tier, o preço e as proteções.
- **03.02 A conta conforme o uso.** Uma parada por cenário: o total, o estado diante do aviso e do teto, de onde vem a conta, o que não custa nada e as proteções. No site a escolha passa sozinha, a cada seis segundos, e espera enquanto o mouse está em cima. Na apresentação, cada tecla vai à parada seguinte.

Você escreve os dados uma vez só, e o kit tira deles as duas partes.

## Formato

```json
"cost": {
  "unit": "US$",
  "source": "Preços públicos da AWS em sa-east-1, sem impostos. Conta feita, ainda não medida.",
  "limit": { "value": 5, "alert": 3, "note": "É um aviso, não uma trava." },
  "items": [
    { "block": "sender", "what": "300 e-mails de confirmação", "how": "US$ 0,10 por mil e-mails" },
    { "id": "domain", "name": "Domínio", "sub": "registro anual", "icon": "domain", "what": "1 domínio", "how": "US$ 12 por ano, contados como US$ 1 por mês" }
  ],
  "scenarios": [
    { "id": "expected", "name": "Uso esperado", "text": "300 inscrições por mês", "note": "…", "values": { "sender": 0.03, "domain": 1 } },
    { "id": "bots", "name": "Robôs sem limite", "text": "100 mil envios do formulário", "note": "…", "values": { "sender": 10, "domain": 1 }, "without": ["rate"] }
  ],
  "guards": [
    { "id": "rate", "name": "Limite de envios", "text": "…", "holds": ["sender"] },
    { "id": "captcha", "name": "Confirmação contra robôs", "text": "…", "holds": ["sender"], "planned": true }
  ]
}
```

`cost` é opcional: sem ela a seção não aparece. Um projeto que não paga nada para rodar não a leva.

## Os campos

| Campo | O que leva | De onde sai | Limite |
| --- | --- | --- | --- |
| `unit` | A moeda da conta, uma só: «US$», «R$» | A seção de custo do brief | Até 4 |
| `source` | De onde vêm os preços, de que região, se a conta foi medida ou só calculada e o que ficou sem verificar. Fica à vista, sob as duas partes | As fontes dos preços, no brief | Até 120 |
| `limit` | Opcional. `value`: o teto do mês. `alert`: o valor em que o aviso chega. `note`: o que o teto faz e o que não faz, que aparece com o mouse sobre o teto | O teto do brief | `value` maior que zero; `alert` menor que `value`; `note` até 100 |
| `items` | O que a solução usa e paga, peça por peça, também o que sai de graça | A conta do brief, item a item | De 1 a 16 |
| item: `block` ou `id` | Um dos dois. `block`: o `id` de um bloco do diagrama técnico. `id`: algo pago que não está no desenho (domínio, licença, plano) | | Sem repetir |
| item: `name`, `sub`, `icon` | Só com `id`: o nome, uma segunda linha e um dos «ícones de bloco» de `list` | | `name` até 22, `sub` até 32 |
| item: `what` | O que a peça consome no mês esperado | A conta | Até 70 |
| item: `free` | O que o free tier cobre, e se tem prazo. Sem free tier, tire o campo | A pesquisa de preços | Até 110 |
| item: `how` | O preço da unidade, ou por que não é cobrada. Obrigatório para o que custa algo em algum cenário | A pesquisa de preços | Até 110. Um de `free` ou `how` sempre |
| `scenarios` | O mês em cada uso | Os cenários do brief | De 2 a 5 |
| cenário: `id`, `name` | Um nome curto, e o nome da parada: «Uso esperado» | | `name` até 22 |
| cenário: `text` | O uso que o cenário supõe, escrito para caber depois de «com»: «10 mil visitas por mês» | | Até 44 |
| cenário: `note` | O que a parada mostra, em uma ou duas frases | | Até 110 |
| cenário: `values` | O custo de cada item no mês, pelo `id` dele (o `block`, nas peças do desenho). O que falta vale zero | A conta | Zero ou mais, até quatro casas |
| cenário: `without` | Opcional. Os `id` das proteções que o cenário supõe não existir | A conta «com e sem as proteções» | |
| `guards` | Opcional. As proteções: o que segura a conta | As proteções do brief | Até 6 |
| proteção: `id`, `name`, `text` | Um nome curto, a proteção em poucas palavras e o que ela faz | | `name` até 30, `text` até 90 |
| proteção: `holds` | Os `id` dos itens que ela protege. Vazia: vale para a conta toda | | Obrigatória, ainda que `[]` |
| proteção: `planned` | `true` quando ela ainda não existe na primeira entrega | As entregas | |

## As regras

- **Um item é o que vem numa fatura.** Num serviço cobrado pelo uso, cada bloco é um item. Num servidor alugado ou num plano de preço fixo, o item é o servidor ou o plano, por `id`, e o `what` diz o que roda nele: os blocos que moram nele não são itens.
- **`block` ou `id`.** O que é bloco do diagrama técnico entra por `block` e herda o nome e o ícone dele. O que se paga e não é bloco entra por `id`, e na AWS aparece fora da moldura, em «Também na conta». Sem diagrama técnico, tudo entra por `id`. O que pesa na conta merece ser bloco do técnico, ainda que seja só encanamento (uma saída de rede, um balanceador): é assim que o preço aparece dentro da moldura.
- **A ordem dos `items` não importa:** a página ordena do mais caro ao mais barato no mês esperado, nas duas partes.
- **Dois itens do mesmo serviço** (três buckets) se distinguem pelo recurso, que é o `name` do bloco no diagrama técnico: numa lista apertada a página mostra o recurso no lugar do nome repetido. Dê a cada bloco um `name` que se entenda sozinho.
- **O primeiro cenário é o mês esperado:** é ele que o mapa mostra. Os outros vêm em ordem de uso crescente. Uma economia que depende de uma resposta que ainda falta também pode ser um cenário («Rede já pronta», com a conta que sobra). A comparação com outra arquitetura não entra: é decisão, e mora no brief.
- **Os valores são por mês**, na moeda de `unit`. Um preço anual, ou pago adiantado por vários meses, é dividido pelos meses que cobre, e o `how` diz o valor cheio. Entre o preço de entrada e o de renovação vale o de renovação, e o `how` diz os dois. O que se paga uma vez só não entra na seção. O que fica ligado o mês inteiro diz isso no `what`.
- **Uma moeda só.** Um preço em outra moeda é convertido, e `source` diz o câmbio e o dia.
- **Um preço que você não verificou** diz isso no `how` ou no `free`, e `source` avisa que há preços sem verificar.
- **Escreva em `values` o que a conta mostraria, com até quatro casas.** Nunca arredonde para zero o que é cobrado: 10 mil leituras que dão US$ 0,003 entram como `0.003`. Abaixo de meio centavo a página escreve «< US$ 0,01».
- **«free tier» ou «sem custo».** Você não escreve essas palavras. «sem custo» é só para o que não é cobrado, e aí `how` diz por quê; «free tier», para o que um free tier cobre. A página decide pelo item que vale zero: «free tier» quando tem `free`, «sem custo» quando não tem.
- **Uma proteção é o que segura o gasto.** Com `holds` vazia ela vigia a conta toda, como um aviso de orçamento, que avisa e não trava. `planned` a desenha tracejada, e a peça que só tem proteções assim diz «sem proteção ainda».
- **`without` é o «e se não houvesse»:** a proteção aparece riscada naquela parada. Os `values` do cenário já são os da conta sem ela. Um cenário que só existe porque uma proteção deixou de valer (o plano grátis acabou) também a leva em `without`.
- **O que acende em cada parada do 03.02:** a proteção de um item cujo valor mudou em relação ao mês esperado e, quando o total muda, a que vigia a conta toda. A planejada não acende. Confira se as acesas são as de que a `note` fala.
- **A seção fala de dinheiro.** Um limite que não é dinheiro (uma cota de envios por dia) e um estrago que não é dinheiro (o lembrete que não sai) são desafios da «Visão geral». Aqui, a `note` do cenário diz numa frase que a conta não muda e o que para.
- **Os números são os do brief.** Falta um preço ou um cenário? Volte à pesquisa ou ao dono. Não calcule de cabeça na hora de montar a página.

## Quando há mais do que cabe

- **Mais de 16 coisas pagas:** junte as menores num item próprio, `"id": "others"`, com o nome «Outros», diga em `what` o que são e some os valores delas em cada cenário.
- **Mais de 6 proteções:** fique com as que seguram as peças mais caras.
- **Mais de 5 cenários:** fique com o esperado, o que mais faz a conta subir, e esse mesmo com e sem a proteção que mais pesa.

## O que o script confere

Cada erro diz o campo e o que ele espera. `check` também diz a conta que o leitor vai ver: uma linha com quantos itens, cenários e proteções, o teto e o aviso, e uma linha por cenário com o total e o estado. **Compare com o brief antes de montar:** os totais precisam bater. O script confere a forma, e não os preços.

No endereço, `?stop=1` abre o site na segunda parada (a contagem começa em zero) e `?auto=0` segura a troca sozinha.
