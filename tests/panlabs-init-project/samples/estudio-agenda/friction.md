# Fricção: teste da skill `panlabs-init-project` no estúdio de pilates

## Onde a skill não foi clara

1. **`references/landing-cost.md`, «O que a seção mostra» e «As regras».** O guia diz que o mapa usa a moldura do diagrama técnico e que o `id` fica fora dela, em «Também na conta». Fora da AWS a moldura é `group`, e o mapa não fez isso: pôs os oito itens numa caixa só, «Onde o projeto roda». Domínio, Cloudflare, Resend e R2 aparecem dentro. O «VPS com Coolify» sumiu. Não achei o que fazer nos dados. Deixei.
2. **`references/landing-cost.md`, «block ou id».** Não diz como lançar um servidor que contém outras peças. Aqui o maior custo (93%) é o VPS, que é moldura e não bloco. Lancei como `id`.
3. **`SKILL.md`, passo 4, ponto 3 (infraestrutura como código).** Não diz o que é um Dockerfile ou um Compose num Coolify, nem o que fazer quando não há infraestrutura como código e o banco é criado num painel. Decidi: Dockerfile é da aplicação; banco, tarefa e cópia se criam no painel; um repositório só.
4. **`SKILL.md`, passo 6, `repos.yaml`.** Sem filhos, `repos` fica vazio. Assim o setup não sabe que o único repositório é privado, nem a stack, nem o tipo. O formato não tem onde pôr isso no principal. Segui a regra e a informação ficou só no brief e no `project.json`.
5. **`SKILL.md`, passo 6, campo `owner`.** «Sai do endereço remoto ou do pedido.» Não havia nenhum dos dois. Pus um marcador com comentário.
6. **`references/landing-architecture.md`, `repositories[].kind`.** «O principal, se ele só guarda documentos.» Não diz o `kind` de um principal que também guarda o código. Usei `app`.
7. **Mesmo guia, `creates` e `content`.** Peça criada à mão não tem quem a crie. Com `creates` e `content` juntos, «Site e API» aparecia duas vezes no «Detalhe». Deixei só `content`. R2, Resend e Cloudflare não aparecem na entrega: o relatório não mostra quem os configura.
8. **Mesmo guia, «Os campos de um diagrama».** O limite de 20 vale para o título da raia. Para o título da moldura não há limite escrito, mas o script cobra 20.
9. **`SKILL.md`, passo 4, ponto 5 (custo) e `landing-cost.md`.** Nada sobre moeda com preços em dólar: que câmbio, de que dia, onde escrever. Supus R$ 6,00 e escrevi em `source`.
10. **Mesmo lugar.** Nada sobre preço promocional e renovação (R$ 42,99 contra R$ 77,99). Usei a renovação e pus os dois em `how`.
11. **Mesmo lugar, «com e sem as proteções».** Com VPS de preço fixo e e-mail grátis que recusa, o abuso não aumenta a conta. O estrago é o lembrete não sair. O guia só fala em dinheiro. Fiz um cenário com o mesmo total e expliquei na `note`.
12. **`landing-cost.md`, `without`.** Não diz que o cenário que troca de plano deve tirar a proteção do plano grátis. Na foto, «Plano grátis que recusa» aparecia aceso no cenário que já pagava o plano. Pus `without: ["free"]`.
13. **`SKILL.md`, passo 2.** Manda perguntar de onde vêm as peças prontas quando o pedido não diz. Para uma dona que não programa, a pergunta não faz sentido. Decidi que não há catálogo.
14. **`references/landing.md`, `name`.** «Se o pedido não traz nome, o título do brief.» Ninguém diz quem escolhe o título. Escolhi «Agenda Pilates».
15. **`SKILL.md`, passo 3, «verificado, se você leu na fonte hoje».** Não diz se o resumo de uma busca conta. Marquei como não verificado.

## Erros do script que eu não entendi de primeira

Nenhum ficou sem entender. Houve um só: «architecture.components.technical.lanes[2].title» tem 25 caracteres, e o limite é 20. Encurtar «VPS Hostinger com Coolify» para «VPS com Coolify» resolveu. A surpresa foi o limite não estar no guia (item 8).

O aviso «sem logotipo, saem as iniciais» foi claro.

## O que eu decidi sozinho

- decidido sozinho: não há catálogo de peças prontas.
- decidido sozinho: nome «Agenda Pilates».
- decidido sozinho: Next.js, PostgreSQL no próprio VPS, Better Auth, Resend.
- decidido sozinho: fila de envio com prioridade para lembrete e link de entrada.
- decidido sozinho: o link só sai para aluna cadastrada; sessão de 90 dias.
- decidido sozinho: sem infraestrutura como código; um ambiente só.
- decidido sozinho: `owner` com marcador.
- decidido sozinho: câmbio de R$ 6,00 e domínio a US$ 11 por ano.
- decidido sozinho: custo do VPS pelo preço de renovação.
- decidido sozinho: travas do login entram na entrega 2 (por isso aparecem como planejadas).
- decidido sozinho: ficar no plano grátis do e-mail em vez de pagar para não ter limite por dia.

## O que não coube

- O título da moldura técnica foi encurtado (ver acima).
- Ficaram 4 desafios. O quinto seria «dados pessoais das alunas». Com cinco, o limite cai de 104 para 75 caracteres por texto.
- Ficaram 6 proteções, o máximo. A regra de limite do Cloudflare ficou fora.
- Por escolha, e não por limite: o GitHub não entrou como item de custo, e Docker e Hostinger não entraram na stack.

## O que achei estranho no relatório

Olhei o site e os 13 slides. Nos slides não consegui fotografar a stack, os desafios nem as paradas 2 e 3 dos custos: o endereço com `s=` não chegou nesses passos.

**Abertura**
- «Sai: Setup agêntico, configuração mono ou multi-repo». A `SKILL.md` diz que o setup ainda não foi escrito. O relatório promete o que não existe.
- «O que existe: códigos e documentos». Aqui só existe um caderno.

**Visão geral**
- Ficou boa.
- «Cota de 100 e-mails» quebrava em «e-» e «mails». Troquei por «envios».
- Cinco das oito tecnologias saem com iniciais (PostgreSQL, Resend, Coolify, Cloudflare, Better Auth).
- No slide 3 a frase saiu apagada na foto. Pode ser a animação pega no meio. Não confirmei.

**Arquitetura**
- O lógico ficou bom.
- O técnico com o banco na mesma raia embolou os rótulos «lembra» e «copia». Separei em duas raias. As duas linhas ainda se cruzam.
- Com um repositório só, a entrega fica vazia: três ícones numa caixa enorme.
- No slide «Detalhe» o desenho ocupa só a esquerda, o cartão fica estreito, o texto quebra em quatro linhas e a descrição do repositório some.
- «Dá o conteúdo de PostgreSQL» soa estranho.
- VPS e «Site e API» usam o mesmo ícone. Não há ícone de servidor.

**Custos e FinOps: as duas partes contam a história?** Só em parte. A 03.02 conta bem. A 03.01 não.

*03.01*
- O VPS aparece como irmão das outras peças, e não como o lugar onde o site, o banco e a tarefa rodam.
- «sem custo» em três peças não diz que é porque moram no VPS. Só no mouse.
- A caixa se chama «Onde o projeto roda», mas tem o domínio e três serviços de fora.
- Os cartões ficam altos e quase vazios.
- O total sai como «R$ 83 , 49», com buraco em volta da vírgula. No slide salta aos olhos. Na 03.02 o mesmo número sai certo.

*03.02*
- Conta bem o principal: a conta é fixa e o teto só estoura quando o e-mail passa de 3 mil por mês (R$ 203,49).
- «Robôs no formulário» mostra R$ 83,49 e «dentro do teto». Quem passa rápido acha que está tudo bem. O perigo real só está na frase.
- «Free tier ou sem custo» mostra ícones sem nome, e dois são iguais.

**O que o modelo de dados dificultou dizer**
- Que um servidor contém as peças.
- Um limite que não é dinheiro (100 e-mails por dia), o maior risco do projeto.
- Um estrago que não é dinheiro (lembrete não sai).
- Que o VPS se paga adiantado: R$ 1.031,76 por 24 meses. A seção só tem valor por mês. A dona ia querer saber disso.
- Preço promocional contra renovação.
- Duas moedas e o câmbio: só cabem no rodapé.

**Rodapé e slide final**
- Sem problema.

## O que não verifiquei

- Câmbio de R$ 6,00.
- Preço do domínio.
- Quanto a dona paga hoje pelo VPS.
- Brevo: a página de preço veio vazia.
- Plano grátis do GitHub e minutos de Actions.
- Registros DNS que a Resend pede.
- Se o R2 pede cartão.
- Tarefa agendada e GitHub App do Coolify: li só o resumo de uma busca.
- Se a cópia do Coolify funciona com o R2: a página fala em S3 compatível e não cita o R2.
- Versões de Next.js e PostgreSQL.
