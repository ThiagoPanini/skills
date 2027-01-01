# Os testes de uma skill moram no acervo, fora do gate

Substitui o ADR 0002 num ponto: uma skill pode ter os testes dela neste repositório, em `tests/<skill>/`. O 0002 tirou as suítes porque custavam mais do que o erro que pegavam, num acervo em que nenhuma skill era crítica. A `panlabs-init-project` mudou a conta: ela cria repositórios e faz commits, e foi um ensaio em repositórios descartáveis que achou, antes da primeira rodada de verdade, o defeito que a teria quebrado; são os testes que impedem que ele volte. Ela nasceu no repositório de um projeto, com os testes ao lado. Quando veio para o acervo, deixá-los lá separaria os testes do código que eles testam.

O resto do 0002 continua valendo: o padrão não exige teste de nenhuma skill, e o gate e a esteira não rodam os testes de ninguém. Quem muda o código de uma skill que tem testes roda os que cobrem a mudança. Assim a entrega continua levando segundos, e uma suíte lenta não segura o trabalho de outra skill.

A alternativa recusada foi manter o 0002 inteiro e deixar os testes só no histórico do projeto de origem, como as duas suítes anteriores ficaram no histórico deste. Ela volta a valer para a skill cujos testes passem a custar mais do que pegam: nesse caso, apague a pasta dela em `tests/` e anote aqui o commit de onde recuperá-la.

## Consequências

- Uma regressão só aparece se alguém rodar os testes: nada os cobra.
- `tests/` não chega a quem instala, porque o instalador só leva o que está em `skills/`.
- Os testes de uma skill podem trazer dados de projetos, ferramentas de manutenção do kit e arquivos de terceiros. Vale para eles o que vale para a skill: o que é de terceiros leva a licença ao lado.
