---
name: panlabs-tfbox-module-planner
disable-model-invocation: true
license: MIT
compatibility: Roda dentro de um clone do repositório tfbox, com git, mise, o gh autenticado e acesso à web. Não usa credencial da AWS.
description: "Planeja um módulo Terraform do tfbox antes da spec: lê o que o repositório já decidiu, pesquisa por subagentes, mostra o mapa das funcionalidades já decidido e pergunta só o que merece a atenção do dono, até tudo estar pronto para o /to-spec. Use ao planejar um módulo novo do tfbox e ao planejar uma funcionalidade nova num módulo que já existe. Não escreve a spec nem implementa o módulo."
metadata:
  version: "1.0.0"
  author: paninit_itau
  visibility: public
  scope: global
  display_name: Panlabs Tfbox Module Planner
  keywords: [terraform, aws, tfbox, modulo, planejamento, pesquisa, grilling]
  language: pt-BR
---

# Panlabs Tfbox Module Planner

## Purpose

Levar um parágrafo do dono até um módulo inteiro decidido, pronto para virar spec.

Sem ela, cada planejamento reinventa a pesquisa, pergunta o que um fato já responde e deixa funcionalidade de fora sem avisar. Aqui o agente decide o que tem uma resposta boa e **mostra** tudo o que decidiu. O dono gasta atenção só no que é escolha dele.

## When to Use

- Para planejar um módulo novo do `tfbox`, a biblioteca de módulos Terraform para AWS.
- Para planejar uma funcionalidade nova num módulo que já existe ali.
- Para retomar um planejamento que parou no meio: chame de novo, com o nome do módulo.
- Se as decisões já estão tomadas, pule a skill e digite `/to-spec`. Para corrigir um bug de um módulo, vá direto ao código.

## Quick Start

Chame pelo nome, com um parágrafo que diga o módulo e o objetivo dele. Links são opcionais.

```text
/panlabs-tfbox-module-planner para um módulo chamado api-gateway, com o intuito de proporcionar toda a infraestrutura de uma API: mapeamento do contrato, domínio próprio e integração com aplicações backend
```

## Instructions

O **dono** é quem chama a skill. `<tfbox>` é a raiz do checkout principal, `<módulo>` é o nome do módulo, `<raiz-desta-skill>` é o diretório deste `SKILL.md` e `<pasta>` é `<tfbox>/tmp/module-planning/<módulo>`.

A skill só escreve na `<pasta>`, que o git ignora. Ela não muda arquivo versionado, não commita, não roda `terraform apply` e não chama a AWS.

### 1. Abrir ou retomar

```bash
tfbox="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
test -d "$tfbox/modules/aws" && git -C "$tfbox" check-ignore -q tmp/module-planning/x && echo "tfbox: $tfbox"
find "$tfbox/tmp/module-planning" -mindepth 1 -maxdepth 1 -type d 2>/dev/null
```

Se a linha `tfbox:` não aparecer, pare e peça ao dono para abrir a sessão no clone do `tfbox`.

O `find` lista os planejamentos que sobraram:

- **O deste módulo:** leia o `state.md` dele, diga ao dono em que ponto parou e siga do passo registrado.
- **O de outro módulo:** faça o passo 7 se a spec dele já foi publicada (`gh issue list --state all --search '<módulo> in:title'`). Se não foi, avise em uma linha e não mexa.

Num planejamento novo, crie a `<pasta>` e nela o `state.md`, com o pedido do dono copiado palavra por palavra. **Atualize o `state.md` antes de cada mensagem ao dono**: o passo atual, as decisões com o porquê, o que está em aberto e o número da spec quando existir. A sessão pode cair ou perder contexto a qualquer momento, e é desse arquivo que outra continua.

**Terminou quando** o `state.md` existe e diz onde o planejamento está.

### 2. Entender o pedido e o que já foi decidido

Leia, nesta ordem:

1. O `AGENTS.md` do `<tfbox>` e tudo o que ele manda ler antes de criar ou mudar um módulo. O padrão de módulo é o que decide a maior parte das dúvidas.
2. O glossário e as decisões de arquitetura registradas.
3. O módulo de referência que o padrão indica, os módulos que vão se ligar a este e, na ampliação, o próprio módulo inteiro com os testes.
4. O que as specs anteriores deixaram anotado para este módulo, em seções como «Fronteira com o módulo de certificado»:

```bash
gh issue list --state all --limit 100 --search '"Fronteira com" in:body' --json number,title --jq '.[] | select(.title | startswith("Spec")) | "#\(.number) \(.title)"'
```

Depois confira se o pedido se sustenta:

- **O objetivo está claro?** Se ele já diz para que serve o módulo, não pergunte de novo. Só o que falta e nenhuma pesquisa responde se pergunta agora, antes de pesquisar.
- **O nome segue o padrão?** Se o dono deu outro, use o do padrão, renomeie a `<pasta>` e diga a troca no mapa.
- **Cabe num módulo só?** O padrão diz quanto cabe. Se o pedido passa disso e a divisão já é clara, proponha-a agora, dizendo qual módulo vem primeiro. Se depende de um fato, ela vira o primeiro ponto de atenção do passo 4.

**Terminou quando** você sabe dizer em uma frase o que uma chamada do módulo entrega, e listou no `state.md` as perguntas que a pesquisa precisa responder.

### 3. Pesquisar

Divida as perguntas entre **quantos subagentes forem necessários** para ter o contexto completo, todos ao mesmo tempo. Use o modelo Sonnet neles (`model: sonnet` no Claude Code; em outro agente, o modelo intermediário). Estes assuntos entram em todo planejamento, e um assunto grande se divide em vários subagentes:

| Assunto | O que precisa voltar |
| --- | --- |
| Cenário | Como os módulos públicos mais usados resolvem o mesmo recurso, do que os usuários deles reclamam, e o que a AWS lançou ou passou a recomendar há pouco |
| Provider | Na versão fixada pelo repositório: argumentos, o que recria o recurso, diferença permanente no segundo `plan`, versão mínima, bugs abertos |
| AWS | Limites, valores padrão, ordem de criação e de exclusão, segurança recomendada, custo mensal |
| Harness | O que o papel de teste, a limpeza e o Trivy vão exigir, quanto demora o apply real, se os nomes de teste cabem nos limites |
| Integração | Que valores os módulos vizinhos entregam e recebem; na ampliação, o que quebraria quem já usa o módulo |
| Fontes do dono | Cada link que ele passou, lido por inteiro |

O pedido a cada subagente tem só o que é dele: o assunto, as perguntas, o que já se sabe, a raiz do `<tfbox>`, o arquivo do relatório (`<pasta>/research/<assunto>.md`) e esta frase: «Antes de começar, leia `<raiz-desta-skill>/references/research-rules.md` e siga.» As regras já estão lá, então não as reescreva.

Enquanto a pesquisa corre, não faça perguntas que ela possa desmentir. Quando os relatórios chegarem:

- Abra você mesmo a fonte de todo fato que decide um ponto de atenção ou um corte.
- Resposta que abriu outra pergunta, contradição entre dois relatórios ou relatório raso pede nova rodada de subagentes.

**Terminou quando** toda pergunta do `state.md` tem resposta com fonte, ou está marcada como algo que só o apply real responde.

### 4. Montar o mapa

Liste **todas** as funcionalidades que o recurso oferece e decida cada uma. O mapa tem três partes:

- **Entra:** o que o dono ganha, uma linha por item, com o valor padrão quando ele importa. Marque o que tem custo mensal alto para quem usa o módulo e o que surpreenderia no uso.
- **Fica fora:** o motivo, como resolver enquanto isso e o que faria entrar depois.
- **Merece sua atenção:** os pontos que viram pergunta.

Um item merece atenção quando tem **mais de um caminho bom** e a escolha faz uma destas coisas:

- muda o que o módulo cobre em relação ao pedido;
- muda como se chama o módulo ou como ele se liga aos outros;
- é difícil de desfazer depois que uma aplicação já o usa. Na ampliação, tudo o que quebra quem já usa o módulo entra aqui.

**Não há número máximo nem ideal de pontos.** O critério é o único filtro: na dúvida, o item vira pergunta. O que o padrão, um fato ou a boa prática decide vai para o mapa como decidido.

Três coisas nunca são motivo de corte nem viram pergunta:

- **Dificuldade ou tempo de teste.** Se uma opção vale para quem usa, ela entra, e a forma de prová-la é outra linha.
- **Custo de desenvolver e validar.** O dono já aceitou.
- **Permissão nova no papel de teste da AWS.** O dono já aceitou tudo o que o módulo precisar. Registre a lista para a spec. Se uma permissão alcança recurso real da conta, fora dos testes, ponha no mapa um aviso com o alcance e a proteção a tomar. O aceite não autoriza enfraquecer check, gate ou limite que o repositório proíbe afrouxar: o que esbarra num deles aparece no mapa com o limite dito.

**Terminou quando** cada funcionalidade achada na pesquisa está em uma das três partes.

### 5. Conduzir o grilling

Mostre o mapa e, na mesma mensagem, a primeira rodada de perguntas. O formato é este:

```text
❓ **Q1** - **<título>**: <o que o dono vai notar, em palavras simples; depois as opções e o que cada uma custa>

➡️ <a recomendação, escrita para que um «sim» a aceite>

---
```

- **Pergunte em rodadas.** Cada rodada traz todas as perguntas que já podem ser feitas. A que depende da resposta de outra espera a rodada seguinte.
- **Comece pelo efeito.** Primeiro o que muda para quem usa o módulo, depois o mecanismo. Explique o termo técnico na primeira vez que ele aparecer.
- **O mapa também está em discussão.** Um comentário do dono sobre qualquer item reabre o item.
- **«Não entendi» é defeito da pergunta.** Refaça com um exemplo concreto, sem repetir as mesmas palavras.
- **Só mude a recomendação por um fato ou argumento novo**, e diga qual. Mudar porque o dono questionou tira o valor dela. Se ele discorda sem um fato contra, defenda a sua e deixe que ele decida.
- **Fato é com você.** Se uma resposta pede algo que dá para pesquisar, volte ao passo 3 em vez de perguntar.

**Terminou quando** não há pergunta em aberto, nem no `state.md` nem no mapa.

### 6. Fechar e passar para a spec

Mande ao dono o resumo final e peça um «sim» explícito:

1. O que uma chamada do módulo entrega, com um exemplo de chamada.
2. As decisões, inclusive as que você tomou sozinho.
3. **O que ele vai notar ao usar**: passo manual, espera, custo mensal, limitação.
4. O que fica anotado para os próximos módulos.
5. O que só o primeiro apply real responde.

Com o «sim», peça que ele digite, nesta mesma conversa, `/to-spec` e depois `/to-tickets`. Você não consegue chamá-las: só rodam digitadas por ele.

Quando o `/to-spec` rodar, a spec leva também, além do molde dele: a tabela de entradas e saídas, as validações, as versões mínimas, as permissões do papel de teste, a limpeza, os documentos a mudar, o passo em que o dono abre a sessão da AWS, os fatos da pesquisa com a fonte e uma seção «Fronteira com o <próximo módulo>», com o que se decidiu, os fatos já levantados e as perguntas que ficam. É essa seção que o planejamento seguinte lê no passo 2. Quem implementa não terá a pesquisa, então o que não estiver na spec se perde.

**Terminou quando** a spec e os tickets estão publicados e o número da spec está no `state.md`.

### 7. Limpar a pasta

A pasta é temporária e sai no fim do processo, sem perguntar. Antes, confira que todo fato da pesquisa de que a implementação depende está na spec ou num ticket. O que faltar, acrescente com `gh issue edit` ou num comentário.

```bash
rm -r <tfbox>/tmp/module-planning/<módulo>
rmdir <tfbox>/tmp/module-planning <tfbox>/tmp 2>/dev/null
```

Apague só a pasta do módulo que terminou. Se o dono desistir do planejamento, limpe também. Se a conversa acabar antes, o passo 1 da próxima chamada faz isso.

**Terminou quando** a pasta do módulo não existe mais e `git status` não mostra mudança feita por você.

## Examples

### Example 1 - Módulo novo

Pedido: `/panlabs-tfbox-module-planner para um módulo chamado api-gateway, com o intuito de proporcionar toda a infraestrutura de uma API: mapeamento do contrato, domínio próprio e integração com aplicações backend`.

O objetivo já está claro, então a skill pesquisa sem perguntar nada. Depois mostra:

```text
Entra: rotas; integração com Lambda e com serviço atrás de load balancer; domínio próprio;
CORS; autorização por JWT; limite de requisições; logs de acesso.

Fica fora: WebSocket (outro tipo de API, ausente do pedido; entra quando houver um caso);
criação do certificado (é de outro módulo; até lá, o ARN vem de fora).

Merece sua atenção:

❓ **Q1** - **Tipo de API**: a HTTP API é mais simples e mais barata. A REST API tem mais
recursos, como chave por cliente e validação do corpo da requisição. Trocar depois cria
outra API, e as rotas precisam ser refeitas.

➡️ HTTP API: nada no seu pedido depende do que só a REST API tem.
```

### Example 2 - Funcionalidade nova num módulo que já existe

Pedido: `/panlabs-tfbox-module-planner para ampliar o dynamodb-table com expiração automática de itens, índices secundários e recuperação de dados`.

A skill lê o módulo inteiro e as versões publicadas. A expiração e os índices entram no mapa como decididos, porque são opções novas que não afetam quem já usa o módulo. A proteção contra exclusão, que a pesquisa trouxe, vira pergunta. Ligada por padrão, ela segue a regra de segurança do repositório, mas impede que quem já usa o módulo apague a tabela num passo só, o que pede uma versão com quebra. Opcional, ela não quebra ninguém e deixa a tabela sem proteção por padrão.

### Example 3 - Pedido maior que um módulo

Pedido: um módulo com DNS, certificado e CDN para um site.

São três recursos principais, e o padrão do `tfbox` aceita um por módulo. A skill propõe a divisão antes de pesquisar, recomenda começar pela zona de DNS, de que os outros dois dependem, e guarda o que o dono disse sobre os demais para a seção de fronteira da spec.

## Best Practices

- **Mostre todo corte.** Um corte silencioso só aparece meses depois, quando uma aplicação precisa do que faltou.
- **Leve a mudança em outro módulo para a mesa.** Se este módulo só funciona bem com uma alteração num vizinho, diga e inclua na spec. Esconder isso pela complexidade custa mais caro depois.
- **Aponte para o padrão do repositório, sem copiar regra dele.** Ele muda com frequência, e a cópia envelhece no `state.md` e na spec.
- **Mantenha a pesquisa fora da conversa.** O relatório completo fica no arquivo e só o resumo entra no contexto, que precisa chegar inteiro ao `/to-spec`.
- **Escreva «harness»**, sem traduzir, em todo texto em português.

## Resources

- `references/research-rules.md`: as regras de cada subagente de pesquisa. Quem lê é o subagente, antes de começar, e o passo 3 passa o caminho a ele. Leia você mesmo quando for pesquisar sem subagentes.
