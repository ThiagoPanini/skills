# A landing page e a apresentação

Dois arquivos, montados dos mesmos dados por `scripts/landing.cjs`:

- `project-landing-page.html`: o site em que se navega.
- `project-presentation.html`: a apresentação em slides, num quadro 16:9. A capa dela é a mesma cena da primeira tela do site.

Cada um é um arquivo só e abre sem internet: as fontes e o vídeo de fundo vão dentro dele. Por isso pesa cerca de 3 MB.

## O que existe hoje

- **A abertura.** A página abre num terminal, sozinho no escuro: o dono digita `/panlabs-init-project` e o pedido, a skill gera os artefatos e avisa que deu certo. Então a janela cresce até passar da tela, e quem lê entra por ela na primeira tela. Roda sozinha, uma vez; uma tecla, um clique ou a rolagem a encerram.
- **A primeira tela**, que também é a capa da apresentação: o nome do projeto no centro, o subtítulo e, embaixo dele, o botão do repositório no GitHub, sobre um vídeo. Acima do nome, «Um projeto gerado por `/panlabs-init-project`». Sob o botão, o bloco «Como este relatório foi feito»: três coisas entram na skill (o pedido, o que existe e as respostas) e três saem dela (o brief e a arquitetura, os custos e FinOps e o setup agêntico). Numa tela estreita ou com menos de 700 px de altura, o bloco mostra só os nomes das seis, sem a descrição de cada uma.
- **A seção «Visão geral»**, em duas partes. «Resumo» traz o projeto numa frase, dita pelo agente, sozinha no meio da página, com quem a disse embaixo, alinhado à direita pelo fim da linha mais larga. «Contexto e tecnologia» traz três grupos, um aberto por vez: as dores de hoje, a stack e os desafios. No site, a escolha passa sozinha de um grupo ao seguinte, a cada nove segundos; ela espera enquanto o mouse está em cima, e um clique dá ao grupo clicado o tempo inteiro de novo. Cada dor se lê como uma mudança de código: a linha que sai e a linha que entra.
- **A seção «Arquitetura»**, em duas partes, cada uma com um botão de alternar sob o título. «Diagrama de componentes» traz o sistema em dois desenhos, «Lógica» e «Técnica». «Repositórios e estratégia de delivery» traz a entrega contada de dois jeitos, «Resumo» e «Detalhe». Nos desenhos, o que está sob o mouse acende com quem ele fala, e as linhas acesas correm no sentido da conversa. Ela tem um guia só dela: `references/landing-architecture.md`.
- **A seção «Custos e FinOps»**, em duas partes. «O custo em cada peça» desenha o ambiente do projeto com o preço de cada coisa paga no mês esperado, e ao lado o total, o teto e as proteções de custo. «A conta conforme o uso» passa pelos cenários, um por parada: o total diante do teto, de onde vem a conta e o que a protege. Sem a chave `cost`, a seção não aparece. Ela tem um guia só dela: `references/landing-cost.md`.
- **O rodapé e o slide final.** Depois da última seção o site tem um rodapé: a marca como na barra do topo, a linha «Relatório de discovery de <nome>, gerado por `/panlabs-init-project`», a data, três colunas («Relatório», com um link por seção que existe; «Projeto», com o repositório, quando os dados têm `repository`, e «Ver como apresentação»; «Feito com», com o agente e o modelo de `overview.ai`) e uma barra com a linha sobre os ícones de terceiros (a frase da AWS só quando a página desenha serviços da AWS) e «Voltar ao topo». A apresentação termina num slide com o nome do projeto, o repositório, a data e quem fez. Tudo sai de dados que a página já tem: não há nada a escrever para ele.

## Os dados

Um arquivo JSON por projeto, em `<raiz>/docs/project.json`. Você escreve só ele. Comece pelo exemplo completo, em `assets/landing/example.json`: copie e troque tudo, inclusive o agente e o modelo, que ali são os de quem escreveu o exemplo.

```json
{
  "name": "Inscrições",
  "summary": "A página de inscrição dos encontros da comunidade: a pessoa se inscreve, recebe a confirmação por e-mail e a organização vê a lista.",
  "updated": "2026-12-29",
  "request": "Preciso de uma página de inscrição para os encontros da comunidade: …",
  "repository": "https://github.com/comunidade/inscricoes",
  "overview": {
    "ai": { "agent": "claude-code", "model": "<o modelo desta sessão>", "says": "O Inscrições tira a lista de presença da planilha: …" },
    "leads": { "pains": "…", "stack": "…", "challenges": "…" },
    "pains": [{ "name": "A planilha é aberta", "text": "…", "relief": "…" }],
    "stack": [{ "group": "Página", "items": [{ "name": "React", "icon": "react", "role": "…" }] }],
    "challenges": [{ "name": "O e-mail precisa chegar", "level": 3, "text": "…", "plan": "…" }]
  },
  "architecture": { "components": { "logical": { "…": "…" }, "technical": { "…": "…" } }, "delivery": { "…": "…" } },
  "cost": { "…": "…" }
}
```

Todo texto é uma linha só, sem quebra de linha, sem Markdown e sem HTML. Os limites são em caracteres, contando os espaços. Uma chave que o kit não conhece gera aviso no primeiro nível e erro dentro de `overview`, de `architecture` e de `cost`.

**Decida as quantidades antes de escrever os textos.** Quantas dores, quantas camadas, quantas tecnologias em cada uma e quantos desafios: são elas que dão o limite de cada texto, nas duas tabelas de «Os limites que mudam com a quantidade».

### A abertura e a primeira tela

| Campo | O que leva | De onde sai | Limite |
| --- | --- | --- | --- |
| `name` | O nome do projeto. Vira o título, em letras grandes | O nome que o dono usa. Se o pedido não traz nome, o título do brief | Até 40. Acima de 16 o título encolhe para caber |
| `summary` | Uma frase que diz o que o projeto é e para quem. Vira o subtítulo | A primeira frase do brief | De 30 a 220 |
| `updated` | A data do relatório | O dia em que os documentos do passo 6 foram gravados. Numa revisão, o dia da revisão | `AAAA-MM-DD` |
| `request` | O pedido que abriu o projeto, resumido como o dono o digitaria. É o que aparece sendo digitado no terminal da abertura | O pedido desta sessão e o que a entrevista mudou nele. Veja «O pedido» | De 60 a 280 |
| `repository` | Opcional. O endereço do repositório principal no GitHub: `https://github.com/dono/projeto`. Vira o botão sob o subtítulo | `git remote get-url origin`, sem o `.git`. Sem repositório no GitHub, ou se ele não pode ser mostrado a quem vai ler o relatório, tire o campo: o botão não aparece | Só endereço do GitHub |
| `hero` | Opcional. Fixa o vídeo de fundo: `{ "video": "basedash" }`. Hoje o kit tem um só: deixe o campo fora | Só com mais de um vídeo no kit, e quando o dono pedir | Os valores que o comando `list` mostra |

### A seção «Visão geral»

`overview` é obrigatório, com as cinco partes abaixo. «De onde sai» aponta para o processo da skill: o `state.md` é o registro do discovery, e o mapa é o do passo 4.

| Campo | O que leva | De onde sai | Limite |
| --- | --- | --- | --- |
| `ai.agent` | O agente que está escrevendo o relatório: você | A sessão. Um dos nomes que `list` mostra em «agentes» | Outro agente pede também `ai.agentName` |
| `ai.agentName` | O nome do agente, como deve aparecer. Só quando `ai.agent` não está na lista: no lugar do logotipo saem as iniciais | A sessão | Até 38 |
| `ai.model` | O modelo que roda a sessão, como o fabricante escreve: «Claude Sonnet 5.6» | A sessão. **Se você não sabe qual é, pergunte ao dono.** Nunca chute, nunca escreva «desconhecido» e nunca deixe o do exemplo | Até 38 |
| `ai.says` | O projeto numa frase, dita por você. Sai entre aspas, em letra grande | Você escreve, depois do brief pronto | De 100 a 218 |
| `leads.pains`, `leads.stack`, `leads.challenges` | Uma linha que resume cada grupo. Aparece ao lado do nome dele | Você escreve, depois dos itens do grupo | Até 145 cada |
| `pains` | As dores: o que incomoda hoje e o que o projeto muda | As dores do `state.md`, como ficaram depois do passo 5 | De 2 a 4 |
| `pains[].name` | A dor em poucas palavras | | Até 28 |
| `pains[].text` | Como é hoje: o fato | | Pela quantidade de dores |
| `pains[].relief` | Como fica com o projeto | | Pela quantidade de dores |
| `stack` | As tecnologias, por camada | O ponto 2 do mapa e a pesquisa de stack | De 1 a 4 camadas, 3 tecnologias ou mais ao todo |
| `stack[].group` | O nome da camada: «Site», «Backend», «Infra e entrega» | | Pela tabela da stack |
| `stack[].items` | As tecnologias da camada | | De 2 a 6, pela tabela da stack |
| `stack[].items[].name` | O nome curto da tecnologia: «Lambda», e não «AWS Lambda Functions» | | Pela tabela da stack: 20, ou 13 com quatro camadas |
| `stack[].items[].icon` | Opcional. O logotipo: um dos nomes que `list` mostra em «logotipos» | | Sem o campo, saem as iniciais |
| `stack[].items[].role` | O que ela faz **neste** projeto, e não o que ela é | | Pela tabela da stack |
| `challenges` | Os desafios: o que vai ser difícil. Cada um vira um pico, tão alto quanto difícil | O ponto 10 do mapa, como ficou depois do passo 5 | De 2 a 5 |
| `challenges[].name` | O desafio em poucas palavras | | Até 32 |
| `challenges[].level` | A altura do pico: 1, 2 ou 3. Você mesmo estima, pela regra de «Os desafios e a altura de cada pico» | | Um número, sem aspas |
| `challenges[].text` | Por que é difícil | | Pela quantidade de desafios |
| `challenges[].plan` | Como enfrentar. Aparece sob «Como enfrentar» | | Pela quantidade de desafios |

### A seção «Arquitetura»

`architecture` leva os dois diagramas de componentes e a entrega pelos repositórios. Os campos, as regras do desenho, as molduras, os serviços da AWS e os limites estão em `references/landing-architecture.md`: leia-o antes de escrever essa chave. Os blocos e as linhas do diagrama técnico são os do ponto 2 do mapa.

### A seção «Custos e FinOps»

`cost` leva o que se paga, os cenários de uso, o teto e as proteções, como o brief os fechou. Os campos, as regras e os limites estão em `references/landing-cost.md`: leia-o antes de escrever essa chave. Escreva-a depois de `architecture`: os itens apontam para os blocos do diagrama técnico.

### Os limites que mudam com a quantidade

Quanto mais itens, menos texto cabe em cada um. Os números foram medidos no slide, que tem altura fixa.

| Quantos | `pains[].text` e `pains[].relief` | `challenges[].text` e `challenges[].plan` |
| --- | --- | --- |
| 2 | 200 | 200 |
| 3 | 155 | 153 |
| 4 | 81 | 104 |
| 5 | não cabe | 75 |

Esta é a tabela da stack. O limite de `role` sai do número de camadas e do tamanho da **maior** camada:

| Camadas | Tecnologias por camada | `role`, pela maior camada | `group` | `name` |
| --- | --- | --- | --- | --- |
| 1 | de 2 a 6 | 130 | 33 | 20 |
| 2 | de 2 a 6 | até 4: 130 · 5: 95 · 6: 85 | 33 | 20 |
| 3 | de 2 a 5 | até 3: 130 · 4: 91 · 5: 53 | 33 | 20 |
| 4 | 2 ou 3 | 66 | 23 | 13 |

O limite é o teto, não a meta. A página fica melhor com textos de uma ou duas linhas: mire na metade.

## Como escrever

Os textos não são inventados na hora de montar a página. Eles saem do discovery: do que o dono disse, do que a pesquisa achou e do que as rodadas decidiram. Por isso o relatório se monta depois do brief, e não traz nada que não esteja nele ou numa decisão registrada. Se faltar matéria para um campo, volte ao dono com uma pergunta, em vez de preencher com uma frase genérica.

- **Frases curtas e fatos.** «Quem se inscreve não sabe se deu certo e pergunta no grupo» diz mais que «a experiência de inscrição é ruim».
- **As palavras do dono**, sem jargão que ele não usou.
- **Nada de endereço, caminho de arquivo ou identificador comprido.** Escreva o nome curto da coisa.
- **Ficam fora** número de conta, segredo e nome de pessoa que o pedido não trouxe.
- **O idioma** é o dos outros documentos do projeto.

### Quando há mais do que cabe

O discovery pode ter mais dores, tecnologias ou desafios do que a página leva. O brief fica com todos. A página fica com os que mais pesam, e você diz ao dono, no fechamento, o que ficou fora dela.

- **Dores:** junte as que têm a mesma causa. Entre as que sobram, fique com as que o dono mais repetiu e com as que têm um fato com data ou número.
- **Desafios:** junte os que têm o mesmo plano. Entre os que sobram, fique com os de pico mais alto.
- **Tecnologias:** tire primeiro o que só ajuda outra peça, e depois junte camadas.

### O pedido

`request` é o resumo do pedido, na voz do dono e na primeira pessoa: «Quero…», «Preciso de…». É o que ele digitaria hoje para pedir este projeto, já com o que a entrevista esclareceu. Uma ou duas frases: o que ele quer e a restrição que mais pesa.

- Parta das palavras dele no pedido desta sessão. Não copie o `summary` nem a frase: o subtítulo descreve o projeto, e o pedido é alguém pedindo.
- Fica fora o que não pode ser mostrado: segredo, número de conta, endereço de repositório privado, nome de cliente.

### O subtítulo e a frase

Os dois aparecem em telas vizinhas e não podem dizer a mesma coisa.

- `summary` diz **o que o projeto é e para quem**. É a primeira frase do brief.
- `ai.says` diz **o que muda** para quem usa. Começa pelo nome do projeto, com artigo: «O Inscrições tira a lista de presença da planilha: …». Escreva sem aspas, que a página já as põe.

### As dores

- Cada dor é um par: `text` é o fato de hoje e `relief` é o que muda **nesse mesmo fato**. Uma dor sem resposta do projeto fica fora da lista.
- A dor é de quem usa ou de quem mantém, e existe hoje. Uma dor que só o agente supôs é pergunta ao dono, e não item da lista.
- O `name` é a dor dita em poucas palavras: «Ninguém recebe confirmação».
- O `relief` diz como fica quando a entrega que resolve a dor estiver no ar. O tempo de transição, em que o jeito antigo ainda roda ao lado, é assunto de um desafio.
- Num projeto que não substitui nada, a dor é o trabalho que hoje se faz à mão, ou o que não dá para fazer.

### A stack

- As camadas são as partes da solução que o dono reconhece, na ordem em que uma pessoa encontra cada uma: primeiro o que ela vê ou recebe, depois o que responde por trás, por fim o que cria e publica.
- **Prefira duas ou três camadas.** Quatro só cabem com três tecnologias em cada uma e nomes de até 13 caracteres. Uma camada com uma tecnologia só se junta a outra, e camadas de tamanhos parecidos ficam melhor.
- Entra o que o dono reconhece pelo nome e o que, se fosse trocado, mudaria o desenho: a linguagem, o framework, os serviços da plataforma e as ferramentas de entrega que o mapa fixou. Uma biblioteca que só ajuda outra peça fica fora.
- **Nunca corte um nome até ele virar outro.** «Actions» não é «GitHub Actions». Se o nome não cabe, use menos camadas.
- Rode `list` e use em `icon` o nome exato. Um serviço sem logotipo próprio leva o da plataforma dele, quando ela está na lista: um serviço da AWS que não aparece ali leva `amazonwebservices`. Para o resto, tire o campo: saem as iniciais, e o `check` avisa quais.

### Os desafios e a altura de cada pico

Um desafio é algo que pode dar errado ou atrasar, com o plano para enfrentar. «Fazer o site» não é desafio. Eles saem do ponto 10 do mapa: do que restringe cedo, do que só uma pessoa faz e do que só a primeira entrega real responde.

O `level` você mesmo estima, sem perguntar ao dono. Considere o desafio como ele fica com o plano que o discovery decidiu, e responda nesta ordem:

1. **É `3`?** Vale uma das duas. Há um momento sem ensaio e sem volta rápida: acontece uma vez, no ar, e quem usa ou quem paga sente se der errado. Ou uma parte do projeto fica parada até alguém de fora dizer sim: um terceiro, uma aprovação. O dono e a equipe dele não são «de fora».
2. **Se não, é `1`?** O caminho é conhecido e já está decidido. Um erro só atrasa quem constrói, e se conserta sem ninguém de fora notar.
3. **Se não é nenhum dos dois, é `2`:** um risco de verdade, mas que dá para testar antes, medir ou limitar. Entram aqui o dano que não se desfaz mas se limita desde o começo, e o erro que pode se repetir mas se testa antes.

| Desafio | Altura | Por quê |
| --- | --- | --- |
| Trocar o endereço do site antigo para o novo, à mão, com o site fora do ar no meio | `3` | Acontece uma vez, no ar, e quem visita sente |
| O provedor de e-mail só libera o envio depois de aprovar o remetente | `3` | Fica parado até um terceiro dizer sim |
| Guardar nome e e-mail de quem se inscreve | `2` | Um vazamento não se desfaz, mas o acesso se limita desde o começo |
| Um serviço aberto à internet, em que um abuso vira conta | `2` | Dá para limitar e medir |
| Peças que nunca rodaram juntas numa conta de verdade | `2` | A primeira entrega serve de ensaio |
| Dois repositórios publicados numa ordem fixa | `1` | O caminho está decidido, e um erro só atrasa quem constrói |

Os picos servem para comparar. Se todos saírem iguais, confira; se continuarem iguais, deixe assim. Escreva no brief, ao lado de cada desafio, a altura e o motivo numa linha: é o que você mostra se o dono perguntar por que um pico é mais alto.

## O que é fixo

A identidade é da skill, igual em todo projeto: o supertítulo, o bloco «Como este relatório foi feito» com todas as palavras dele, o título no centro, a letra, o fundo quase preto, a camada escura sobre o vídeo, a barra do topo, os títulos das seções, as dicas de clique («Clique para ver mais», «Clique para alternar») e as falas do terminal da abertura. Nelas só mudam o pedido, o agente, o modelo e o nome do projeto. O projeto traz só as palavras dele.

**O vídeo de fundo** também é da skill: o kit tem um, listado em `assets/landing/media/media.json`, e os dois arquivos o usam. Com mais de um na lista, o script sorteia o vídeo pelo nome do projeto, e a chave `hero` fixa outro.

## Os comandos

```bash
node <raiz-desta-skill>/scripts/landing.cjs list                           # o vídeo, os agentes, os logotipos e o que um diagrama pode usar
node <raiz-desta-skill>/scripts/landing.cjs list aws <termo>               # procura um serviço no kit de ícones da AWS: «list aws kafka»
node <raiz-desta-skill>/scripts/landing.cjs check <raiz>/docs/project.json  # confere os dados e diz o que seria desenhado
node <raiz-desta-skill>/scripts/landing.cjs build <raiz>/docs/project.json  # grava os dois arquivos ao lado dos dados
node <raiz-desta-skill>/scripts/render-check.cjs <raiz>/docs               # abre os dois arquivos no Chrome e mede o que foi pintado
```

`build` aceita `--out <pasta>` para gravar em outro lugar. Os dados estão certos quando o comando termina com `0 erros`. Cada erro diz o campo e o que ele espera: corrija o dado e rode de novo. Um aviso não impede a montagem.

Depois de montar e conferir, peça ao dono para abrir os dois arquivos no navegador. Na apresentação, as setas trocam de slide e a tecla `F` põe em tela cheia.

### A conferência de render

`check` e `build` não abrem a página. Quem abre é a conferência: ela visita o site em tela larga e em celular, com cada estado que um clique mostraria, e cada slide e passo da apresentação, mede o que o navegador pintou e responde em texto. Rode depois de cada `build`.

- **Reprovação:** erro de script, pedido à rede, rolagem lateral, texto cortado, algo fora do quadro (num slide, atrás da barra de navegação), texto sobre texto, letra pequena demais, ou uma parte que os dados têm e a página não desenhou. O relatório não sai assim. Cada grupo traz uma linha com o que mudar nos dados e o texto exato, para você procurar no `project.json`. Corrija, monte e confira de novo, até três vezes.
- **Indício:** palavra partida ao meio, ou desenho embolado, com os números das linhas que se cruzam. Não segura a entrega: ajuste quando for simples.
- **A última linha é o veredito,** como `render: 0 reprovações, 0 indícios`. O código de saída diz o mesmo: 0 sem reprovação; 1 com reprovação; 2 sem os dois arquivos na pasta; 3 não conferido, porque não há Chrome nem Chromium, ele não abriu ou o Node é mais velho que o 22; 4 quando a própria conferência quebrou.
- **Com 3, entregue** e leve a última linha ao dono. Com 4, leia a mensagem: se ela aponta um dado, corrija; senão, entregue e diga que a conferência quebrou.
- **Nunca mude o kit para passar,** e não tire do relatório o que existe no projeto para um desenho caber: encurte os textos, e o que ainda não couber vai ao dono.

## Limites

- **O `check` confere a forma, e não a verdade.** Ele recusa um campo que falta ou um texto comprido demais. Um fato errado passa: quem responde por ele é você.
- **A conferência de render mede, e não julga.** Ela não vê um slide meio vazio, um alinhamento, o que aparece só com o mouse em cima, nem se o relatório conta bem a história. Isso fica com você e com o dono.
- **O vídeo é AV1.** Chrome, Edge e Firefox tocam. Um navegador que não toca mostra uma imagem parada do mesmo vídeo.
- **O vídeo é de terceiros.** Veio do site que o campo `from` de `assets/landing/media/media.json` nomeia. Está aqui para que a página possa ser refeita. Publicar a skill, ou uma página que o leva, é decisão do dono: avise antes de qualquer push.
- **Os logotipos são marcas dos seus donos.** Vêm do Simple Icons, menos o do Devin, que vem do site dele. A origem deles e os desenhos que têm licença própria estão em `assets/landing/LOGOS-NOTICE.txt`. Vale o mesmo aviso antes de um push.
- **Os três ícones dos grupos** são do Lucide, com a licença em `assets/landing/LUCIDE-LICENSE.txt`.
- **Os ícones de arquitetura da AWS são os oficiais,** do pacote que a AWS publica em `aws.amazon.com/architecture/icons`. A AWS permite o uso para desenhar diagramas de arquitetura e não dá uma licença aberta: são marcas dela. O que ela diz e a data do pacote estão em `assets/aws/NOTICE.txt`. Vale o mesmo aviso antes de um push.
- **Numa janela estreita os desenhos mudam.** O diagrama de componentes é desenhado menor até certo ponto e, abaixo de 960 px, vira uma lista, como a entrega.
- **As fontes** são Geist e Geist Mono, com a licença em `assets/landing/fonts/OFL.txt`.
- **Nunca leia nem mude o kit ao montar a página de um projeto.** Ele é grande e não ajuda a escrever os dados. De `assets/landing`, você abre só o `assets/landing/example.json`.
