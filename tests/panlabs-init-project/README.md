# Testes da panlabs-init-project

A skill em `skills/panlabs-init-project` leva duas coisas com código: o kit do relatório do projeto (site e apresentação), com o script que o monta e o que confere o render, e o setup dos repositórios. Estes são os testes dela. Moram fora da skill porque quem instala recebe só a pasta dela, e rodar a skill nunca precisa deles. O gate e a esteira não os rodam: rode-os depois de qualquer mudança no kit ou num script da skill.

## O que eles pedem

- Node 22 ou mais novo.
- Para os testes que abrem uma página: Chrome ou Chromium. O cliente de navegador é o da própria skill, `scripts/cdp.cjs` (uma cópia do cliente da `panlabs-presentation-builder`, mantida idêntica). Aponte `PL_CDP` para usar outra cópia.
- Numa máquina em que o navegador não acha as bibliotecas do sistema, rode antes `source env.sh`. Ele aponta `LD_LIBRARY_PATH` para `~/.cache/panlabs/chrome-libs`; use `PL_BROWSER_LIBS` quando elas estiverem em outro lugar.

Rode os testes de navegador um de cada vez: lado a lado, um atrasa o outro e eles estouram o tempo.

## O relatório (`landing/`)

Rode a partir deste diretório. Nos comandos, `SKILL` é `../../skills/panlabs-init-project` e `DOCS` é `samples/portfolio/docs`, os dados do relatório do projeto em que a skill nasceu.

| Comando | O que prova |
| --- | --- |
| `node landing/rules.cjs $SKILL $DOCS/project.json` | Cada regra do `landing.cjs check` recusa um dado errado, dizendo o campo, e aceita um que está no limite; um desenho com linhas que cruzam várias raias é avisado, e um calmo passa sem aviso. Sem navegador |
| `node $SKILL/scripts/landing.cjs build $DOCS/project.json --out <dir>` | Monta o relatório num diretório só dele: os testes seguintes o leem |
| `node landing/live.cjs <dir> <dir para as imagens> [say\|hero\|vitrine\|arch\|cost\|foot]` | A página se comporta como deve: a abertura no terminal e os três jeitos de sair dela; a primeira tela, com o bloco de como o relatório foi feito (inteiro e com respiro em tela alta, baixa e estreita, e na capa); a frase sozinha no meio, assinada à direita; os três grupos, com a dica e o relógio que passa por eles; os dois desenhos dos componentes e os dois jeitos de contar a entrega, com os alternadores; o número de cada linha dos componentes (na ordem dos dados, sobre nada, também no exemplo da skill e num desenho com tantas linhas quantas os dados aceitam); o que acende sob o ponteiro e as linhas que correm; cliques, teclado, janela estreita, celular e slides; as duas partes dos custos (as palavras nos cartões, os blocos que se alinham, as paradas do simulador e o relógio dele, o que uma proteção acende); e o rodapé do site, com o slide final. Sem nome, roda as seis partes e termina com `all ok` |
| `node landing/render.cjs` | A conferência de render que vai na skill (`scripts/render-check.cjs`): nenhuma reprovação nos quatro relatórios conhecidos; cada régua pega um defeito plantado, no lugar certo; o slide que o kit já cortou atrás da barra da apresentação é pego naquele kit antigo; e as saídas para quando não há arquivos, não há navegador, o Node é antigo ou a página trava. Não precisa do `env.sh`. O kit antigo está no histórico do repositório do portfolio, no commit `2fe4fcd`: o teste o procura num clone ao lado deste repositório, ou em `PL_PORTFOLIO`, e sem ele deixa essa parte de fora, dizendo isso |
| `node landing/same.cjs <dir A> <dir B> <dir para as diferenças>` | Duas montagens do mesmo projeto desenham as mesmas imagens. Monte o kit da `main` num diretório e o kit mudado em outro: `all the same` quer dizer que a mudança deixou a página aprovada como estava |
| `node landing/limits.cjs <dir>` | Quanto texto cabe em cada campo da «Visão geral», medido na página. Os números do topo do `landing.cjs` e de `references/landing.md` saem daqui. Os limites da «Arquitetura» não foram medidos assim: vieram da página de arquitetura antiga e de olhar os desenhos |
| `node landing/variants.cjs $DOCS <dir>` | Grava cópias das páginas com poucos itens, cheias e com itens demais, para olhar |
| `node landing/shots.cjs $DOCS <dir> <spec>...` | Imagens de um estado da página, para uma pessoa olhar |
| `node landing/where.cjs <A.png> <B.png>` | Onde duas imagens diferem |

## O setup (`setup/`)

O `scripts/setup.cjs` e o `scripts/setup-lib/` da skill: a segunda parte de uma rodada, do `repos.yaml` aos repositórios ligados e com os documentos de agente. Rode a partir deste diretório; pede git 2.32 ou mais novo e não usa a rede. Tudo acontece em repositórios descartáveis, sob `out/setup/`, com uma pasta de repositórios nus no lugar do host e substitutos do `git` e do `gh` na frente do `PATH`: a rodada falha se o script fizer um push, ou se pedir ao `gh` qualquer coisa além de `label list`.

| Comando | O que prova |
| --- | --- |
| `node setup/rules.cjs` | Cada regra do `repos.yaml` recusa um arquivo errado, dizendo o campo ou a linha, e cada forma que um projeto pode ter passa; o comando de criação só leva o algoritmo de hash onde o host deixa escolher |
| `node setup/flow.cjs` | Rodadas inteiras: submódulos que nascem vazios, clones que nascem por pedido e com conteúdo (e uma segunda máquina), um template que demora a chegar e um repositório único com partes. Depois os cenários de guarda de `_guards.cjs`: o que tem de ficar como está (uma pasta comum, outro origin, o que o dono pôs no índice ou deixou sem commit), o que o `check` pega, as etiquetas que o tracker já tem, um projeto que ganha um repositório, um filho em outra conta e um host com outro algoritmo de hash que não o da máquina. Um segundo `apply` não muda nada |

## Para quem muda o kit

O kit é o `assets/landing` da skill. Uma rodada da skill nunca o lê; isto é para quem o mantém.

| Arquivo | O que é |
| --- | --- |
| `page.html` | O esqueleto, com as marcas do que é só do site ou só da apresentação |
| `top.html` | A barra do topo, com os nomes das seções |
| `brand.png`, `favicon.png` | A marca, a mesma imagem do cabeçalho de panlabs.tech (144 px; uma cópia por página, desenhada por `.pl-mark`), e a mesma marca em 32 px para a aba do navegador |
| `kit.css`, `kit.js` | A abertura no terminal, a primeira tela e o que as seções dividem (os ajudantes em `window.PL`) |
| `sections.css`, `sections.js` | O que toda seção usa: a lista das seções (`window.PL_VIEWS`), a moldura de cada uma e o passeio pelos slides |
| `overview.*`, `architecture.*`, `cost.*`, `foot.*` | Uma seção cada: «Visão geral», «Arquitetura», «Custos e FinOps» e o rodapé com o slide final |
| `diagram.json` | O que um diagrama pode usar: os desenhos de linha dos blocos, as molduras e, por provedor, o kit de ícones de onde vêm os serviços. O script lê o mesmo arquivo para conferir os dados |
| `icons.json` | Os logotipos dos agentes e das tecnologias, e os ícones dos grupos. Uma página leva só os logotipos que os dados dela citam |
| `../aws/icons.json` | Os ícones oficiais de arquitetura da AWS. Uma página leva só os serviços que o projeto desenha |

- O visual só muda depois que o dono viu a mudança funcionando numa tela e aprovou. Uma seção por vez.
- No endereço: `?intro=0` pula a abertura e `?boot=0.8` a segura num ponto; `?still` tira todo movimento e `?auto=0` só as mudanças que acontecem sozinhas; `?open=1` abre o segundo grupo da 01.02, `?view=technical` o desenho técnico, `?delivery=detail` a entrega em detalhe, `?stop=1` o segundo cenário dos custos; na apresentação, `?s=N` abre o slide N e `?k=K` o passo K dele.
- O kit da AWS não se edita à mão: o `icons/build-aws.cjs` o gera do pacote oficial. Outro provedor é outra chave em `providers`, no `diagram.json`, com as molduras dele e um kit próprio.

## As propostas ainda abertas (`proposals/`)

O que o dono ainda não escolheu não faz parte do kit, e a skill não leva nada para isso. Uma proposta mora aqui, em arquivos `.css` e `.js`, e aparece na página de verdade por uma ferramenta desta pasta, que monta o relatório com o script da skill e depois põe as propostas nos dois arquivos, junto com as chaves dos dados que o kit ainda não conhece:

```bash
node proposals/draft.cjs $DOCS/project.json <dir de saída> [<dir das propostas>]
```

Não há proposta aberta hoje. As duas últimas entraram no kit: a seção 03, «Custos e FinOps» (`cost.js`, `cost.css`, a chave `cost` dos dados), e o rodapé do site com o slide final (`foot.js`, `foot.css`).

O `proposals/00-bench.*` é o painel com as escolhas, no pé da página. Uma proposta se registra com `window.PL_DRAFT.add(key, name, options)`; a escolha fica no endereço (`?key=option`) e é escrita no `<html>`, um clique recarrega a página com ela, e `?bench=0` esconde o painel. Quando o dono escolhe, a escolhida entra no kit, com as regras no `landing.cjs` e os campos no guia, e os arquivos dela saem deste diretório. Os testes de `landing/` rodam só sobre o kit.

## Os projetos de exemplo (`samples/`)

| Pasta | O que é |
| --- | --- |
| `samples/portfolio` | Os dados do relatório do portfolio, o projeto em que a skill nasceu: só o `docs/project.json`. É a cópia de um dia; o projeto segue no repositório dele |
| `samples/central-de-notas` | Uma ferramenta interna na AWS, com custos fixos, uma rede, quatro repositórios que entregam e quinze coisas na conta |
| `samples/estudio-agenda` | Um produto pequeno num servidor alugado (VPS da Hostinger, Coolify, Cloudflare), um repositório só, a conta em R$ |

Os dois últimos são projetos inventados. Cada um passou pela skill inteira com um agente que nunca a tinha visto e não sabia nada do repositório em que ela nasceu: os passos 1 a 6, com uma folha de respostas no lugar do dono. Mostram como o relatório fica em outros projetos, e são os dados para olhar uma mudança do kit em algo que não é o portfolio. Cada um tem `docs/brief.md`, `docs/project.json`, `repos.yaml` e `friction.md`: o que o agente achou pouco claro na skill, o que decidiu sozinho e o que pareceu errado no relatório. As páginas não ficam no git: monte-as com

```bash
node $SKILL/scripts/landing.cjs build samples/central-de-notas/docs/project.json
node $SKILL/scripts/landing.cjs build samples/estudio-agenda/docs/project.json
```

Depois das rodadas, a única mudança feita nos dados deles foi dar nome aos logotipos que o kit ganhou por causa deles. Os testes de `landing/live.cjs` não dependem dessas duas pastas: o que as rodadas acharam está coberto por variantes do exemplo da própria skill.

## Os logotipos (`icons/`)

O `node icons/build.cjs` grava o `assets/landing/icons.json`, na skill, a partir dos arquivos ao lado dele: os logotipos dos agentes e das tecnologias (Simple Icons, e o site do Devin) e os três ícones de linha dos grupos (Lucide, ISC). Para acrescentar uma tecnologia, ponha o SVG de uma cor só em `icons/raw` e o nome dela na lista `TECH`, dentro do script: o nome é o slug do Simple Icons. O kit guarda só o desenho, pintado na cor do texto, e uma página leva só os logotipos que os dados dela citam, mais a marca do GitHub. Os logotipos são marcas dos seus donos.

A montagem também grava o `assets/landing/LOGOS-NOTICE.txt`, na skill: de onde os logotipos vêm e quais desenhos têm licença própria. Ela tira isso de `icons/licences.json`, que foi feito do arquivo de dados do Simple Icons (`data/simple-icons.json` da versão, casado pelo título dentro de cada SVG), e não digitado à mão. Antes de acrescentar um logotipo, leia o campo de licença da entrada dele: um com licença própria entra em `licences.json`, e um que não é aberto fica fora, como ficaram `vuedotjs` e `tauri` (não comercial) e `webpack` e `keycloak` (termos próprios). `dbt`, `playwright`, `slack` e `twilio` ficam fora porque o Simple Icons os removeu, o que uma marca pode ter pedido. Os desenhos da AWS e o `openai` já estavam aqui quando a versão os tirou. Cuidado: `https://cdn.jsdelivr.net/npm/simple-icons@latest/...` serve a última versão que tinha o arquivo, sem dizer que ele foi removido.

O que um diagrama pode usar: o `assets/landing/diagram.json` é escrito à mão. Os desenhos de linha são do próprio kit, para o que não é serviço de uma nuvem. Os serviços da AWS vêm do kit de ícones oficiais, `assets/aws/icons.json`, que é gerado:

```bash
node icons/build-aws.cjs <o pacote desempacotado>
```

O pacote é o «Icon package» de <https://aws.amazon.com/architecture/icons/>, um zip de uns 14 MB que sai três vezes por ano. Desempacote-o num diretório vazio (o `out/` é ignorado pelo git) e passe esse diretório ao script. Ele guarda o desenho de 48 px de cada ícone de serviço e quatro ícones de grupo, lê todo arquivo como texto e deixa de fora, pelo nome, qualquer arquivo com algo que ele não espera. Os nomes curtos (`s3`, «S3») e os serviços que o `list` mostra primeiro são listas no topo do script. Os ícones são marcas da AWS: o que ela permite está em `assets/aws/NOTICE.txt`, na skill.

## O que nenhum teste aqui vê

Safari, Firefox, uma tela de toque de verdade, um leitor de tela de verdade e um projetor. Só o Chromium sem janela roda estes testes.
