# Agenda Pilates

O agendamento de aulas de um estúdio de pilates: a aluna marca pelo celular, recebe confirmação e lembrete por e-mail, e a dona vê a semana numa tela.

## O problema, para quem e as dores de hoje

Para cerca de 80 alunas, 2 instrutoras e a dona. Cerca de 600 agendamentos e 1.500 e-mails por mês (confirmação, lembrete e cancelamento).

Hoje as alunas marcam pelo WhatsApp e a dona anota num caderno.

- **Horário marcado em dobro.** Já aconteceu.
- **Aluna esquece a aula.** Nada lembra a aluna.
- **Resposta às dez da noite.** A dona responde mensagem de agendamento a qualquer hora.

## Como se mede

Um mês sem horário dobrado, e a dona sem responder mensagem de agendamento fora do horário.

## Restrições

- Roda no VPS da Hostinger (KVM 2: 2 vCPU, 8 GB, Ubuntu), já contratado, com o Coolify instalado e sem mais nada rodando.
- Domínio registrado no Cloudflare, com DNS lá e o proxy ligado.
- Teto de R$ 150 por mês, com tudo, o VPS incluído.
- Prazo: em uso em um mês.
- Um agente de código mantém; a dona aprova cada publicação. Ela não programa.
- Dados pessoais: só nome, e-mail e telefone das alunas.
- Um ambiente só, o de produção.

## Decisões

| Decisão | Por quê | Quem |
| --- | --- | --- |
| Aluna entra por link no e-mail; dona e instrutoras, por e-mail e senha | A aluna não guarda senha | dona |
| Um repositório só, privado, no GitHub pessoal, com documentos e código | Um agente mantém tudo, e um merge leva tudo | dona |
| Cópia do banco uma vez por dia, no R2 | Aceita o plano grátis do Cloudflare | dona |
| Pagamento de aula fora | Não foi pedido | dona |
| Serviço de e-mail de terceiros com plano grátis | A conta precisa caber no teto | dona |
| Linguagem TypeScript | Preferência dela | dona |
| Next.js num contêiner só, para telas e API | Uma linguagem e uma publicação | agente |
| PostgreSQL no próprio VPS, criado pelo Coolify | Já está pago e tem cópia agendada | agente |
| Better Auth para o link e a senha | Tem o link por e-mail e deixa proibir cadastro por ele | agente |
| Resend para o e-mail | Plano grátis de 3.000 por mês e 100 por dia, conferido na fonte | agente |
| Fila de envio no banco: lembrete e link de entrada primeiro | A cota recusa sem tentar de novo | agente |
| O link de entrada só sai para aluna cadastrada pela dona; a sessão dura 90 dias | Fecha o abuso e poupa a cota | agente |
| Sem infraestrutura como código: banco, tarefa e cópia se criam uma vez no painel do Coolify | Um servidor, um repositório | agente |
| Lembrete por tarefa agendada do Coolify | Dispensa outra peça | agente |
| Sem catálogo de peças prontas | O pedido não cita nenhum | agente |

## Fica fora

| O que | Por quê | Como viver sem | O que faria entrar |
| --- | --- | --- | --- |
| Pagamento de aula | Decisão da dona | Cobra como hoje | Querer cobrar pelo sistema |
| Aviso por WhatsApp | O pedido pede e-mail | Lembrete por e-mail | Falta por esquecimento continuar mais de uma vez por semana |
| Aplicativo de loja | O site abre no celular | Atalho na tela do celular | Alunas pedirem |
| Ambiente de teste separado | Um estúdio só, pouco risco | Testes no PR e na máquina do agente | Uma publicação quebrar o que está no ar |

## Quem publica o quê

O Coolify acompanha o repositório pelo GitHub App. No PR, os testes rodam no GitHub. No merge na `main`, o Coolify constrói a imagem pelo Dockerfile e publica. O merge é a aprovação da dona. O banco, a tarefa do lembrete e a cópia se configuram uma vez no painel do Coolify, na entrega 1.

## Custo por mês (R$)

Câmbio suposto de R$ 6,00 por dólar (não verificado). Conta feita, não medida.

| Peça | Uso suposto | Preço da unidade | Grátis | Por mês | O que segura o gasto | Desde quando |
| --- | --- | --- | --- | --- | --- | --- |
| VPS Hostinger KVM 2 | 1 servidor | R$ 42,99 no contrato de 24 meses; renova a R$ 77,99 (verificado) | não | **R$ 77,99** | Preço fixo, pago adiantado | entrega 1 |
| Domínio | 1 | cerca de US$ 11 por ano (não verificado) | não | **R$ 5,50** | Preço anual fixo | já existe |
| Site, banco e tarefa | no VPS | não cobrados à parte | — | R$ 0 | O VPS é fixo | entrega 1 |
| Cloudflare (DNS, proxy) | 80 alunas | plano Free | plano com 1 regra de limite de pedidos (verificado) | R$ 0 | Plano sem cobrança por uso | entrega 1 |
| Cloudflare R2 (cópia) | menos de 1 GB, 30 cópias | US$ 0,0185 por GB-mês acima do grátis (verificado) | 10 GB, 1 milhão de gravações e 10 milhões de leituras | R$ 0 | Guardar só 30 cópias | entrega 1 |
| Resend (e-mail) | 1.500 por mês | Pro a US$ 20 por 50 mil (verificado) | 3.000 por mês e 100 por dia (verificado) | R$ 0 | O plano grátis recusa o excesso, sem cobrar | entrega 1 |
| **Total** | | | | **R$ 83,49** | | |

O repositório privado no GitHub e os testes no PR não são cobrados no plano grátis (não verificado).

Com o preço promocional do VPS, o total seria R$ 48,49. A conta usa a renovação, que é o valor que fica.

### Cenários

| Cenário | Uso | VPS | Domínio | E-mail | Resto | Total | Teto de R$ 150 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Uso esperado | 80 alunas, 1.500 e-mails | 77,99 | 5,50 | 0 | 0 | **R$ 83,49** | dentro |
| Estúdio maior | 4.000 e-mails no mês | 77,99 | 5,50 | 120,00 | 0 | **R$ 203,49** | passa |
| Robôs no formulário, sem as travas de login | 10 mil pedidos de link | 77,99 | 5,50 | 0 | 0 | **R$ 83,49** | dentro, mas o lembrete para |

Com as travas, o cenário dos robôs fica igual ao esperado.

### Teto e proteções

Teto: R$ 150. Não há aviso por valor: o que segura a conta são o preço fixo do VPS e o plano grátis, que recusa em vez de cobrar. O teto só estoura se alguém trocar a Resend pelo plano pago.

| Proteção | Segura | Existe na primeira entrega |
| --- | --- | --- |
| Plano grátis da Resend | e-mail | sim |
| VPS de preço fixo | VPS | sim |
| Guardar 30 cópias | R2 | sim |
| Link só para aluna cadastrada | e-mail | não, entrega 2 |
| Limite de pedidos de link | e-mail | não, entrega 2 |
| Aviso de cota perto do fim (80 no dia) | e-mail | não, entrega 3 |

## O que só a dona faz

- Criar a conta na Resend e a do R2 (entrega 1).
- Instalar o GitHub App do Coolify no repositório (entrega 1).
- Mexer no DNS: apontar o domínio ao VPS e colar os registros da Resend (entrega 1).
- Aprovar cada publicação, aceitando o PR (sempre).
- Cadastrar as alunas e passar o caderno para o sistema (entrega 4).

## Pendências

- Informar a conta do GitHub (o `repos.yaml` tem um marcador).
- Confirmar o que a dona paga hoje pelo VPS e o preço do domínio.
- Confirmar o nome do projeto.

## Fatos para a especificação

- Resend: 100 e-mails por dia e 3.000 por mês no grátis; acima, erro 429 sem fila; o dia vira à meia-noite UTC; cada destinatário conta. Fonte: https://resend.com/docs/knowledge-base/account-quotas-and-limits (verificado).
- Better Auth: `disableSignUp` impede cadastro pelo link; o link vale 5 minutos por padrão; o envio é uma função nossa. Fonte: https://www.better-auth.com/docs/plugins/magic-link (verificado).
- Cloudflare Free: 1 regra de limite, por caminho, contada por IP, em janela de 10 s. Fonte: https://developers.cloudflare.com/waf/rate-limiting-rules/ (verificado).
- R2: 10 GB grátis por mês. Fonte: https://developers.cloudflare.com/r2/pricing/ (verificado).
- Coolify: cópia agendada com envio a S3 e retenção por número. Fonte: https://coolify.io/docs/databases/backups (verificado). O uso com o R2 não é citado pela página.
- Coolify: tarefa agendada roda dentro do contêiner, no fuso do servidor, e é desligada após 10 falhas seguidas. Fonte: https://coolify.io/docs/core/automation/scheduled-tasks/overview (lido pelo resumo de uma busca; não verificado).
- Coolify: com o GitHub App, cada push publica. Fonte: https://coolify.io/docs/applications/sources/github/auto-deploy (lido pelo resumo de uma busca; não verificado).
- Node 24 é LTS. Fonte: https://nodejs.org/en/about/previous-releases (verificado).
- Versões de Next.js e de PostgreSQL: não verificadas.
- Registros DNS pedidos pela Resend: não verificados.

## Entregas em ordem

1. **Esqueleto no ar (semana 1).** Repositório, Dockerfile, aplicação no Coolify pelo GitHub App, PostgreSQL, tarefa agendada que manda um e-mail de teste, domínio verificado na Resend, DNS e proxy no Cloudflare, cópia no R2 com uma restauração testada. Sem função para a aluna. Para a spec: versões; modo TLS entre o Cloudflare e o VPS.
2. **Marcar e cancelar (semana 2).** Login por link e por senha, horários, marcação, cancelamento, confirmação por e-mail, travas do login (inclui a regra de limite do Cloudflare no caminho do link). Para a spec: vagas por horário; até quando a aluna cancela; quem cadastra a aluna e cria os horários; o que as instrutoras podem fazer.
3. **Lembrete e semana (semana 3).** Lembrete na véspera, tela da semana, fila de envio e aviso de cota. Para a spec: hora do lembrete; o que a tela da semana mostra.
4. **Virada do caderno (semana 4).** Cadastro das alunas, marcações já feitas, uma semana em paralelo. Para a spec: como a dona digita as marcações antigas; o texto do aviso à turma.

## Só a primeira entrega real responde

- Se o e-mail cai na caixa de entrada.
- Se o VPS aguenta construir a imagem e atender ao mesmo tempo.
- Se a cópia no R2 restaura.
- Se o certificado funciona com o proxy ligado.

## Desafios

| Desafio | Plano | Altura | Motivo da altura |
| --- | --- | --- | --- |
| A virada do caderno | Digitar antes, uma semana em paralelo, avisar a turma | 3 | Acontece uma vez, no ar, e a aluna sente |
| Cota de 100 envios por dia | Fila com prioridade para lembrete e link; aviso à dona aos 80 | 2 | Dá para medir e limitar |
| Tudo num servidor só | Cópia diária no R2 e restauração testada | 2 | Risco real, testável antes |
| Duas alunas na última vaga | O banco confere a vaga ao gravar | 1 | Caminho conhecido e decidido |
