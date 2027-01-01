# O setup: do plano ao trabalho pronto

O setup começa quando o dono já disse «sim» aos documentos do discovery. Ele lê o `<raiz>/repos.yaml` e deixa o projeto pronto para a primeira spec: os repositórios existem, estão ligados ao principal e cada um tem os documentos de agente.

Ele não faz push, não cria recurso de nuvem, não monta gate nem pipeline e não muda configuração de repositório, fora as etiquetas de triagem do principal.

## Quem faz o quê

| Momento | Quem | O que acontece |
| --- | --- | --- |
| Plano | o script, com `plan` | Compara o `repos.yaml` com o que existe e diz o que falta. Não muda nada |
| «Sim» | o dono | Autoriza criar ou pedir os repositórios, as etiquetas e os documentos |
| Criação | você | Cria ou pede cada repositório pelo processo do lugar, e cria as etiquetas |
| Espera | o script, com `wait` | Confere, só com `git`, se cada repositório já existe |
| Aplicação | o script, com `apply` | Traz cada repositório para a pasta dele, liga ao principal, grava os documentos e faz commit local |
| Conferência | o script, com `check` | Diz em texto o que está certo, o que falhou e o que ficou pendente |

Não há arquivo de controle. Cada comando refaz a conta a partir do `repos.yaml` e do que existe na pasta e nos endereços remotos. Por isso uma sessão que caiu no meio continua de onde parou: chame o `plan` de novo e siga dali.

## Os comandos

```bash
node <raiz-desta-skill>/scripts/setup.cjs validate <raiz>
node <raiz-desta-skill>/scripts/setup.cjs plan <raiz>
node <raiz-desta-skill>/scripts/setup.cjs wait <raiz> [--minutes 30] [--every 15]
node <raiz-desta-skill>/scripts/setup.cjs apply <raiz> [--branch <nome>] [--standards <stack>=<skill>]...
node <raiz-desta-skill>/scripts/setup.cjs check <raiz> [--all]
```

A última linha de cada comando começa com `setup:` e é o veredito. O código de saída diz o mesmo:

| Código | Sentido |
| --- | --- |
| 0 | Certo |
| 1 | Algo falhou: leia a mensagem |
| 2 | Entrada errada: `repos.yaml` inválido ou ausente, argumento errado, ou a `<raiz>` não é a raiz de um repositório git |
| 3 | Feito até onde dava: algum repositório ainda não existe |

## Criar ou pedir um repositório

O `repos.yaml` diz, em `create.via`, como um repositório nasce neste lugar. O `plan` repete isso para cada repositório que falta, com a visibilidade que ele deve ter. Num lugar que não tem a visibilidade pedida, diga isso ao dono junto com o plano.

**Criação direta (`direct`).** Rode o comando que o `plan` mostrou. Num host em que ele não mostra comando, use o meio que o lugar oferece, com o nome, a conta e a visibilidade do `repos.yaml`. O repositório nasce vazio, e é assim que deve ficar: o `apply` cria o primeiro commit na máquina. Esse commit só leva os documentos de agente: README e licença não são do setup. Diga isso no plano, porque um repositório público sem licença é escolha do dono. Um repositório com `template` nasce com o conteúdo do template, e o `apply` o trata como repositório que já tem história.

**Pedido por formulário (`request`).** O repositório de `create.at` recebe os pedidos em issues de formulário, e uma automação do lugar cria o repositório.

1. Leia a definição dos formulários em `.github/ISSUE_TEMPLATE/` desse repositório. Cada formulário tem um título, etiquetas e campos, cada campo com um rótulo, um tipo e, às vezes, uma lista de opções.
2. Escolha o formulário e a opção que correspondem ao `template` de cada repositório. Preencha os campos com o que está no `repos.yaml` e no brief.
3. Um campo obrigatório sem resposta nos documentos é pergunta ao dono. Faça-a junto com o plano, no passo 9, e não depois do «sim».
4. Mostre no plano cada pedido já preenchido, campo por campo.
5. Depois do «sim», procure um pedido que cite o nome do repositório, no título ou no corpo, aberto ou fechado há pouco. Só se não houver, abra o pedido. O título é o prefixo do formulário seguido do nome do repositório. O corpo repete o que o formulário produziria: para cada campo, uma linha `### <rótulo>`, uma linha em branco e o valor. As etiquetas são as do formulário.
6. Não anote o pedido em lugar nenhum. O `wait` olha para o repositório, não para a issue. A resposta a um campo que só o formulário pede vale só para esta sessão.

Num host do GitHub, os comandos são estes:

```bash
gh api repos/<conta>/<repositório de pedidos>/contents/.github/ISSUE_TEMPLATE --jq '.[].name'
gh api repos/<conta>/<repositório de pedidos>/contents/.github/ISSUE_TEMPLATE/<formulário> --jq .content | base64 -d
gh issue list --repo <conta>/<repositório de pedidos> --search '<nome> in:title,body' --state all
gh issue create --repo <conta>/<repositório de pedidos> --title '<prefixo><nome>' --label '<etiqueta>' --body-file <arquivo com o corpo>
```

- **A automação recusou o pedido ou pediu algo que você não sabe:** pare e leve ao dono o que ela respondeu.
- **O `wait` acabou e o repositório não apareceu:** leia o pedido, porque a automação costuma responder nele, e leve a resposta ao dono.
- **As etiquetas não ficaram no pedido:** quem abre uma issue por comando sem permissão de escrita no repositório de pedidos perde as etiquetas, sem aviso, e uma automação que depende delas ignora o pedido. Nesse caso, entregue ao dono os campos já preenchidos para ele abrir o pedido pelo formulário, e rode o `wait`.

**À mão (`hand`).** Diga ao dono o que pedir a quem cria repositórios: o nome, o template, a visibilidade e para que serve cada um. Depois rode o `wait`.

**Com uma ferramenta da sessão.** Se a sessão tem uma ferramenta própria do lugar para criar repositórios, ela pode substituir o comando, depois do mesmo «sim» e com os mesmos dados.

**O algoritmo de hash.** Com `link: submodule`, cada filho precisa nascer com o mesmo algoritmo de hash do principal, `sha1` ou `sha256`: o git recusa ligar um repositório de outro algoritmo, e o algoritmo não muda depois que o repositório nasce. O `plan` diz qual é, na linha «algoritmo de hash» de cada repositório que falta, e no github.com o comando de criação já o leva em `--hash-algorithm`. Nunca tire essa opção: se o `gh` da máquina não a conhece, ele é antigo, e quem decide entre atualizá-lo e criar o repositório pelo site é o dono. Num pedido por formulário ou à mão, diga o algoritmo junto com o nome e a visibilidade; se o formulário não tem onde dizer, é pergunta ao dono, no passo 9. Com `link: clone` não há o que combinar: cada filho fica com o algoritmo que o host lhe deu.

**A descrição pública.** A descrição com que o repositório nasce é o `purpose` do `repos.yaml`, escrito no idioma dos documentos. Quando o projeto publica em outro idioma (o `AGENTS.md` do principal costuma dizer, e as descrições dos outros repositórios da conta mostram), escreva a descrição nesse idioma, no comando ou no pedido. É a única parte do comando do `plan` que você muda. Mostre o texto no plano e diga que trocou; o `repos.yaml` fica como está.

**As etiquetas.** Num host do GitHub, o `plan` lê as etiquetas que o principal já tem e mostra o comando de cada etiqueta de triagem que falta: rode-os junto com a criação. Uma etiqueta que já existe com outra descrição ou outra cor vem avisada, antes do comando que a troca: mostre isso no plano, para o «sim» do dono valer também para a troca. Se ele preferir a etiqueta como está, não rode esse comando. Quando o `plan` não consegue ler as etiquetas, ele mostra os cinco comandos e diz isso: confira você mesmo antes de criar. Em outro host ele só diz os nomes: crie-as pelo meio do lugar ou diga no plano e no fechamento que ficam por criar.

## Esperar

O `wait` confere de tempos em tempos se cada repositório do `repos.yaml` já responde no endereço dele, e avisa quando cada um aparece. Um repositório com `template` só conta como nascido quando o conteúdo do template chegou: vazio, ele ainda está a caminho. Ele termina com 0 quando todos existem e com 3 quando o tempo acaba.

- **Tempo padrão:** 30 minutos. Mude com `--minutes` quando o dono disser quanto a criação costuma levar.
- **O tempo acabou:** diga ao dono o que falta e pare. Não crie o repositório por outro caminho: o processo do lugar é o que vale.
- **Parte nasceu, parte não:** você pode rodar o `apply` assim mesmo. Ele aplica nos que existem, termina com 3 e completa o resto quando for chamado de novo.

## Aplicar

Para cada filho, o `apply` faz o que o estado dele pede:

| Estado do repositório | O que o `apply` faz |
| --- | --- |
| Ainda não existe no endereço | Pula, avisa e termina com 3 |
| Existe e está vazio, sem `template` | Cria a pasta como repositório novo, na branch `main`, com o algoritmo de hash e o endereço do repositório do host, grava os documentos e faz o primeiro commit, só na máquina |
| Existe e está vazio, com `template` | Trata como ainda não nascido: o conteúdo do template não chegou. Pula, avisa e termina com 3 |
| Existe e já tem commits | Clona na pasta. Se a branch em que ele ficou é a principal do repositório, cria a branch de `--branch` e grava os documentos nela |
| A pasta já é este repositório | Só completa o que faltar |

Depois ele liga o filho ao principal, do jeito que o `repos.yaml` manda em `link`:

- **`submodule`:** registra a pasta como submódulo, com endereço relativo, e guarda no principal o commit em que ela está. Também liga, só nesta máquina, as duas configurações do git que o `AGENTS.md` manda ligar num clone novo: a que mostra o código dos filhos no diff do principal e a que recusa publicar um ponteiro para commit que não está no remoto. Essa recusa só passa a valer para um filho depois do primeiro push dele.
- **`clone`:** põe a pasta no `.gitignore` do principal. O git do principal deixa de enxergá-la.

Por fim ele grava os documentos do principal e faz um commit local só com o que escreveu. O que o dono tinha mudado e não tinha a ver com o setup fica fora desse commit.

**As opções:**

- `--branch <nome>`: o nome da branch que recebe os documentos num repositório que já tem história. O padrão é `agent-setup`. Passe o nome que o lugar exige quando a seção «O que o lugar fixa», do brief, falar de nomes de branch.
- `--standards <stack>=<skill>`: uma vez para cada stack que tem uma skill de padrão de código instalada. É a que se apresenta, na lista de skills que a sessão mostra, como o padrão de código daquela linguagem ou ferramenta. A stack é escrita como no `repos.yaml`. O `CODING_STANDARDS.md` do repositório passa a apontar para ela. Sem a opção, o arquivo nasce dizendo que ainda não há padrão escrito.

**Os erros, e o que fazer:**

| Mensagem | O que fazer |
| --- | --- |
| A pasta existe e não é um repositório | Não apague. Diga ao dono o que há nela e deixe que ele decida |
| A pasta é um repositório com outro endereço | Não troque o endereço. Diga ao dono os dois endereços |
| O repositório usa outro algoritmo de hash que o principal | Ele não pode ser submódulo, e o setup não trouxe nada dele. Leve ao dono as duas saídas: recriar o repositório com o algoritmo do principal, ou trocar `link` para `clone`. Nunca apague um repositório do host por conta própria |
| A pasta usa um algoritmo de hash aqui e o repositório usa outro no host | O host recusaria um push dessa pasta. Não apague. Diga ao dono o que há nela e deixe que ele decida |
| Um arquivo que o setup ia mudar tem mudança sem commit | O setup não tocou nesse repositório. Diga ao dono qual é o arquivo: ele faz o commit ou guarda a mudança, e você roda o `apply` de novo |
| Um hook recusou o commit | Conserte o que o hook aponta e rode o `apply` de novo. Nunca pule o hook |
| O `repos.yaml` é inválido | Corrija o arquivo pelo que a mensagem diz. Se a correção muda uma decisão do discovery, é o dono quem decide |

## Os documentos

| Onde | O que entra | Como |
| --- | --- | --- |
| Principal | `AGENTS.md`: o mapa dos repositórios, o que fazer num clone novo, as regras entre repositórios e o bloco das skills | Bloco gerado |
| Principal | `CLAUDE.md`, os três arquivos de `<raiz>/docs/agents/` (`issue-tracker.md`, `triage-labels.md` e `domain.md`) e `docs/delivery.md` | Escrito uma vez |
| Principal | `.gitignore` com `.worktrees/` e, com `clone`, as pastas dos filhos | Linhas garantidas |
| Cada repositório de código | `AGENTS.md`: o que ele é, onde ficam os documentos e os tickets do projeto e a ordem de entrega | Bloco gerado |
| Cada repositório de código | A seção «Gate» do `AGENTS.md`, `CLAUDE.md`, `CODING_STANDARDS.md` | Escrito uma vez |

Num projeto de um repositório só, o principal é também o repositório de código e recebe os dois conjuntos.

- **Bloco gerado** fica entre duas linhas de marca no `AGENTS.md` e é refeito a cada `apply`, a partir do `repos.yaml`. Para mudá-lo, mude o `repos.yaml`. O que está fora das marcas nunca é tocado: um `AGENTS.md` que veio do template fica como veio, com o bloco no fim.
- **Escrito uma vez** só é gravado se o arquivo, ou a seção, não existir. Depois é do projeto: as retros o corrigem, e o setup não volta a mexer.
- **O `CLAUDE.md`** tem uma linha, `@AGENTS.md`. É a ponte para o agente que só lê esse nome.
- **O `docs/delivery.md`** sai de um de três modelos, conforme o projeto: um repositório só, submódulos ou clones.
- **O gate** nasce pendente. A seção diz que o primeiro ticket com código o cria, ou escreve ali o comando que o template já trouxe.
- **O que o lugar fixa em todo repositório** não é copiado para os documentos: mora na seção «O que o lugar fixa» do brief, e cada `AGENTS.md` aponta para ela.

## Conferir

O `check` confere item por item. O que está certo vem contado numa linha só, e `--all` mostra cada um. O resto vem uma linha por item, começando com `falha`, `aviso` ou `pendência`:

- **Falha:** algo que o setup devia ter feito e não está feito. Um documento que sumiu, um bloco diferente do `repos.yaml`, um filho que não está ligado como o arquivo manda. Rode o `apply` e o `check` de novo.
- **Aviso:** algo que merece o olho do dono e não impede o trabalho. Um `CLAUDE.md` que não aponta para o `AGENTS.md`, uma etiqueta que falta, um `docs/delivery.md` escrito para outra forma de projeto, um brief sem a seção «O que o lugar fixa».
- **Pendência:** o que ainda vai acontecer. O gate de cada repositório, um repositório que não nasceu, os commits locais que esperam o push do dono.

Sem o meio de ler as etiquetas, a linha diz «não conferido». Leve-a ao fechamento como está.

## Fechar

O fechamento do passo 11 diz ao dono o que existe, o que ficou pendente e quem resolve cada pendência. Os comandos de push que o `apply` mostra vêm na ordem certa: primeiro cada filho, na ordem de entrega, e por último o principal. Com submódulos a ordem importa, porque o principal aponta para commits dos filhos que só existem no remoto depois do push deles. No primeiro push nada garante essa ordem: o git só confere um filho que já foi publicado uma vez. Diga isso ao dono junto com os comandos.

## Um exemplo

O discovery de um site fechou com três filhos ligados por submódulo, numa conta que deixa criar repositório direto. O `plan` mostra os três como «não existe», com o comando de criação de cada um, e as etiquetas. O dono responde «sim». A skill roda os comandos, o `wait` confirma os três, o `apply` faz nascer cada filho na pasta dele com um commit local, liga os três ao principal e grava os documentos. O `check` termina sem falha, com três linhas «gate: pendente», e o fechamento mostra os comandos de push na ordem. Num lugar em que o repositório nasce por pedido, muda só o meio: a skill lê o formulário, mostra cada pedido já preenchido, abre os pedidos depois do «sim» e o `wait` segura a sessão até os repositórios aparecerem.

## Rodar de novo

- **Um repositório novo no projeto:** a revisão do discovery o acrescenta ao `repos.yaml`. O `plan` mostra só ele como faltando, e o `apply` refaz o bloco do principal com a linha nova.
- **O projeto mudou de forma** (de um repositório só para vários, ou de uma ligação para outra): o `docs/delivery.md` e o `issue-tracker.md` de `<raiz>/docs/agents/` foram escritos uma vez, para a forma antiga, e o `check` avisa. Se ninguém os mudou, apague os dois e rode o `apply`, que grava os da forma nova. Se o projeto já os corrigiu, leve o aviso ao dono.
- **Um repositório que saiu do `repos.yaml`:** o setup não desliga nem apaga nada. Diga ao dono o que sobrou na pasta.
- **Mudou o que o lugar fixa:** mude a seção «O que o lugar fixa» do brief. Os documentos de cada repositório apontam para ela e não precisam mudar.

## Limites

- **Tickets só nas GitHub Issues.** Os três arquivos de `docs/agents/` e as etiquetas descrevem o GitHub. Se o projeto usa outro tracker, diga ao dono que esses arquivos precisam ser trocados por ele.
- **O pedido por formulário foi ensaiado só com um lugar de mentira.** No primeiro uso de verdade, confira com o dono o pedido preenchido antes de abrir.
- **Os modelos são uma primeira versão.** O que o projeto aprender vai para os documentos dele, não para os modelos.
