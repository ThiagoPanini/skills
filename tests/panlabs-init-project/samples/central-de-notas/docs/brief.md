# Central de Notas: brief

A central que recebe o XML das notas fiscais dos fornecedores, deixa os dados pesquisáveis e mostra ao financeiro o que falta lançar.

Data: 2026-12-31. Discovery feito com o dono; a conta de custo é calculada, não medida.

## Problema e para quem

Para 12 pessoas do financeiro. Umas 6 mil notas por mês, com pico de 2 mil por dia nos três últimos dias úteis (o fechamento).

### Dores de hoje

- Alguém baixa cada XML, abre e digita no ERP. Demora.
- A digitação tem erro.
- Nota se perde na caixa de entrada.

## Como se sabe que deu certo

- A nota é lançada no mesmo dia em que chega.
- Nenhum mês com nota perdida.

## Restrições

| Restrição | Valor |
| --- | --- |
| Conta e região | Conta AWS da empresa, sa-east-1 |
| Peças | Módulos Terraform do time de plataforma |
| Teto | US$ 150 por mês |
| Ambientes | Só produção no MVP; homologação depois |
| Rede | API em sub-rede privada. Saída para a internet só se for inevitável |
| Login | Usuário e senha da própria central (Cognito). Login corporativo depois |
| Dados | Fiscais (CNPJ, razão social, valores), sem dado pessoal sensível. XML guardado por 5 anos |
| Repositórios | Na organização da empresa no GitHub, privados, um por deploy, infraestrutura separada |
| Stack | Python no backend, React na tela, PostgreSQL |
| Prazo | Seis semanas para a primeira versão útil |
| Quem mantém | Três pessoas do time do dono |

## Arquitetura em uma página

1. **Chegada por e-mail.** O fornecedor manda o XML em anexo para uma caixa só para isso. O SES recebe e grava o e-mail no bucket de entrada, que avisa uma fila.
2. **Leitura.** A função leitora pega da fila, abre o arquivo, registra que ele chegou, guarda o XML no bucket de arquivo (5 anos) e grava a nota no PostgreSQL. O que falha várias vezes vai para uma fila de mortas, com alarme.
3. **Uso.** O financeiro abre a tela (site estático em CloudFront), entra com usuário e senha (Cognito) e chama a API (Fargate atrás de um ALB, que confere o token). A API busca, marca como lançada e exporta o CSV.
4. **Envio manual.** A tela pede à API um endereço assinado e grava o XML no mesmo bucket de entrada. Dali segue o caminho 2.

## Decisões

| Decisão | Por quê | Quem |
| --- | --- | --- |
| O SES recebe o e-mail em sa-east-1 | O SES recebe nessa região, e os dados ficam no Brasil | agente |
| Um bucket de entrada para e-mail e envio manual | Um caminho só de leitura, com a mesma fila e os mesmos alarmes | agente |
| Fila SQS com fila de mortas entre o bucket e a função | Uma falha não pode perder nota | agente |
| Todo arquivo é registrado no banco antes de ser lido | A tela mostra também o que falhou | agente |
| Nota única pela chave de acesso da NF-e | A mesma nota chega duas vezes e não pode aparecer duas vezes | agente |
| E-mail bruto apagado aos 90 dias; XML guardado por 5 anos | A retenção pedida é do XML | agente (retenção: dono) |
| API em contêiner (ECS Fargate com ALB), uma tarefa de 0,25 vCPU | Usa o módulo pronto e cabe no teto. A função custaria uns US$ 61 a menos, mas a entrada HTTP não está no catálogo | agente, aceita pelo dono |
| Sem NAT. Três endpoints de interface numa zona (ECR api, ECR dkr, logs) e gateway do S3 | A API não precisa de internet. NAT custaria mais | agente |
| O ALB confere o token do Cognito | A API privada não busca as chaves na internet | agente |
| A API e a função entram no banco por IAM, sem senha guardada | Sem o endpoint do Secrets Manager: economiza US$ 15,33 por mês | agente |
| Função com limite de execuções simultâneas | Banco pequeno tem poucas conexões | agente |
| Tela aberta na internet, com login | O financeiro acessa sem VPN | dono |
| Só NF-e no MVP; NFS-e e CT-e ficam guardados e aparecem como «não lido» | Cada um tem outro formato | dono |
| A caixa antiga é encaminhada pela TI para o endereço novo | Fornecedor atrasado não perde nota | dono |
| Um repositório por deploy: infra, api, leitor, web | Preferência do time | dono |
| A API é dona das tabelas; o leitor só grava | Um lugar para as mudanças de banco | agente |
| GitHub Actions com papel da AWS por OIDC | Sem chave guardada no GitHub | agente |
| Nomes dos recursos passam pelo Parameter Store | Os apps não leem o state do Terraform | agente |
| FastAPI na API; React com TypeScript e Vite na tela | Padrão comum em times Python e React | agente |

## Fica fora

| Item | Motivo | Como viver sem | O que faria entrar |
| --- | --- | --- | --- |
| Integração com o ERP | Fica para depois | CSV do que falta lançar | Entrega seguinte, depois de saber o que o ERP importa |
| NFS-e e CT-e | Outros formatos | Aparecem como «não lido», com o arquivo para baixar | Volume que justifique |
| Consulta da situação na SEFAZ (cancelamento) | Pede saída para a internet e certificado digital | O financeiro consulta no portal antes de pagar | Nota cancelada lançada por engano |
| Login corporativo | Entra depois | Usuário e senha da central | Pedido da TI |
| Ambiente de homologação | Entra depois | Teste local e nos PRs | Primeira mudança que não dá para testar antes |
| Cadastro de usuários na tela | São 12 pessoas | O time cria no console do Cognito | Entrada e saída frequente de gente |
| Leitura do PDF (DANFE) | O dado vem do XML | O PDF fica no e-mail por 90 dias | Fornecedor sem XML |

## Custo por mês

Preços de tabela em sa-east-1, sem impostos, lidos em 2026-12-31. Conta de 730 horas. «nv» é preço não verificado na fonte.

### Peça por peça, no mês esperado (6 mil notas)

| Peça | Consumo | Preço da unidade | Free tier | US$ |
| --- | --- | --- | --- | --- |
| Balanceador (ALB) | 730 h, 0,1 LCU, 2 IPs públicos | 0,034/h; 0,011/LCU-h; 0,005/h por IP | não considerado | 32,92 |
| API (Fargate) | 1 tarefa, 0,25 vCPU, 0,5 GB, 730 h | 0,0696/vCPU-h; 0,0076/GB-h | não há | 15,48 |
| Endpoints de interface | 3, numa zona, 730 h | 0,021/h cada; 0,01/GB | não há | 45,99 |
| Banco (RDS db.t4g.micro) | 730 h, 20 GB gp3 | 0,034/h; 0,219/GB-mês | não considerado | 29,20 |
| Recebimento (SES) | 6 mil e-mails, 1 bloco cada | 0,10 por mil e-mails; 0,09 por mil blocos | não há | 1,14 |
| Bucket de entrada | 4,5 GB (90 dias), 6 mil gravações | 0,0405/GB-mês; 0,007 por mil PUT | não considerado | 0,22 |
| Bucket dos XML | 7,2 GB no quinto ano | 0,0405/GB-mês | não considerado | 0,33 |
| Bucket da tela | poucos MB | 0,0405/GB-mês | não considerado | 0,001 |
| Função leitora | 12 mil execuções | coberta | 1 milhão de execuções e 400 mil GB-s (nv) | 0 |
| Fila | perto de 700 mil pedidos, quase todos da função olhando a fila | 0,40 por milhão (nv) | 1 milhão (nv) | 0 |
| Cognito | 12 usuários | coberto | 10 mil por mês, sem prazo | 0 |
| CloudFront | 12 pessoas | coberto | 1 TB e 10 milhões de requisições (nv) | 0 |
| Logs | 1 GB | 0,90/GB (nv) | não considerado | 1,00 |
| Senha mestra do banco | 1 segredo | 0,40 (nv) | não há | 0,40 |
| Imagens da API (ECR) | 0,5 GB | 0,10/GB-mês (nv) | não considerado | 0,05 |
| **Total** | | | | **126,73** |

O e-mail médio de 250 KB e o XML médio de 20 KB são suposições. A primeira entrega mede.

Não há domínio nem licença novos: usa-se um subdomínio da empresa. Conta nova da AWS pode ter créditos de free tier; a conta acima não os usa.

### Cenários

| Cenário | Uso | O que muda | Total | Estado |
| --- | --- | --- | --- | --- |
| Uso esperado | 6 mil notas por mês | | US$ 126,73 | abaixo do aviso |
| Volume triplicado | 18 mil notas por mês | ALB 33,73; SES 3,42; entrada 0,67; XML 1,00; logs 3,00 | US$ 132,94 | abaixo do aviso |
| Enxurrada barrada | 20 mil e-mails de lixo de 2 MB num dia, e o alarme funciona | SES 17,54; entrada 1,98; logs 1,05 | US$ 144,94 | passou do aviso |
| Enxurrada sem alarme | 200 mil e-mails de lixo de 2 MB no mês | SES 165,14; entrada 17,82; fila 0,02; logs 1,40 | US$ 308,75 | passou do teto |

O pico do fechamento (2 mil notas num dia) não muda o total: o que pesa é o que fica ligado o mês todo.

### Teto e proteções

Teto: US$ 150. Aviso: US$ 140. **Não há trava de verdade para o e-mail que chega:** o SES cobra cada um. O aviso de orçamento só chega depois do gasto.

| Proteção | O que segura | Já na primeira entrega? |
| --- | --- | --- |
| Tamanho fixo, sem autoescala (1 tarefa, banco sem crescer sozinho) | API e banco | sim |
| Limite de execuções simultâneas da função | Função | sim |
| E-mail bruto apagado aos 90 dias | Bucket de entrada | sim |
| Logs guardados por 30 dias | Logs | sim |
| Aviso de orçamento em US$ 140 | Conta toda, só avisa | sim |
| Alarme de e-mails demais, com passo à mão para desligar a regra | SES e bucket de entrada | não, entrega 3 |

A margem é de US$ 23. Se a VPC da plataforma já tiver os três endpoints, o total cai para perto de US$ 81.

## O que só uma pessoa faz

| O quê | Quem | Quando |
| --- | --- | --- |
| Criar a conta e a VPC, com sub-redes privadas | time de plataforma | antes da entrega 1 |
| Publicar os registros DNS: verificação do domínio no SES, MX do subdomínio, certificado e endereços da tela e da API | TI | entrega 1 |
| Criar o primeiro usuário do banco para o acesso por IAM | quem mantém | entrega 1 |
| Criar os 12 usuários no Cognito | quem mantém | entrega 3 |
| Encaminhar a caixa antiga para o endereço novo | TI | entrega 3 |
| Avisar os fornecedores do endereço novo | financeiro | entrega 3 |

## Pendências

| Pergunta | Quem responde | Suposição | Se estiver errada |
| --- | --- | --- | --- |
| O módulo do ECS aceita a regra de conferir token no ALB e cria o repositório de imagem? | time de plataforma | sim, com pequeno acréscimo | escrever a regra, ou um endpoint do Cognito a mais |
| O módulo da Lambda aceita rede privada e limite de execuções? | time de plataforma | sim | escrever a função à mão |
| A VPC já traz os endpoints de ECR e logs? | time de plataforma | não | a conta cai US$ 46 |
| Nome da organização no GitHub | dono | `a-confirmar` | o setup não cria os repositórios |
| O ERP importa CSV? | financeiro | não se sabe | muda o que a integração futura economiza |

## Só a primeira entrega real responde

- Se o ALB aceita o token do Cognito que a tela manda, inclusive no pedido de verificação do navegador (CORS). A AWS apresenta esse recurso para serviço a serviço.
- Se a tarefa da API sobe só com os três endpoints.
- O tamanho real dos e-mails e dos XML.
- Como criar o primeiro usuário do banco sem saída para a internet.

## Fatos para a especificação

| Fato | Fonte |
| --- | --- |
| O SES recebe em sa-east-1 (`inbound-smtp.sa-east-1.amazonaws.com`) | https://docs.aws.amazon.com/general/latest/gr/ses.html |
| E-mail de até 40 MB pode ir para o S3; acima disso é recusado (a recusa não foi verificada) | https://docs.aws.amazon.com/ses/latest/dg/quotas.html |
| Receber pede domínio verificado por DNS, MX e permissão para o SES | https://docs.aws.amazon.com/ses/latest/dg/receiving-email-setting-up.html |
| Fargate 1.4 sem internet pede os endpoints de ECR (api e dkr), o gateway do S3 e o de logs | https://docs.aws.amazon.com/AmazonECR/latest/userguide/vpc-endpoints.html |
| O ALB confere JWT RS256 num listener HTTPS; o endereço das chaves é público | https://docs.aws.amazon.com/elasticloadbalancing/latest/application/listener-verify-jwt.html |

## Entregas, em ordem

Seis semanas. Cada entrega termina com algo no ar. Ordem dos repositórios: infra, api, leitor, web.

### Entrega 1: esqueleto (semanas 1 e 2)

Um e-mail enviado ao endereço de verdade atravessa SES, bucket, fila, função e banco, e aparece numa lista na tela, depois do login. Passa pelos quatro repositórios. Proteções da primeira entrega ligadas. Fica fora do esqueleto, se o DNS atrasar: o SES; no lugar dele, um arquivo posto à mão no bucket de entrada, o que não prova o recebimento.

Para a spec: como o leitor extrai o anexo; o que a lista mostra.

### Entrega 2: leitura, busca e envio manual (semanas 3 e 4)

Todos os campos da NF-e, nota única pela chave de acesso, busca e envio pela tela.

Para a spec: que campos se pesquisam; o que fazer com anexo compactado (zip), vários XML num e-mail e XML repetido.

### Entrega 3: pendências, CSV e virada (semanas 5 e 6)

Lista do que falta lançar, marcar como lançada, CSV, alarmes, usuários do financeiro, encaminhamento da caixa antiga e aviso aos fornecedores.

Para a spec: colunas e formato do CSV; quem pode desmarcar uma nota; o que a tela mostra para um arquivo não lido.

## Desafios

| Desafio | Altura | Por que essa altura | Plano |
| --- | --- | --- | --- |
| Trocar o endereço de envio dos fornecedores | 3 | Depende de terceiros, um a um | A TI encaminha a caixa antiga, e o financeiro avisa os fornecedores |
| Depender da plataforma e da TI | 3 | Conta, VPC e DNS são de outros times | Pedir na primeira semana e testar com arquivos postos à mão |
| Nenhuma nota pode se perder | 2 | Dano sério, mas dá para testar antes | Registrar todo arquivo, fila de mortas com alarme e erro visível na tela |
| API sem saída para a internet | 2 | Risco real, que o esqueleto prova | Três endpoints, token conferido no ALB |
