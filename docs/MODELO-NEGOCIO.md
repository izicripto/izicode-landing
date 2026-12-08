# Modelo de negócio — raciocínio por trás dos preços

Os números vivem em `app/src/lib/planos.ts`. Este documento explica **por que** cada um é o que é, para que um ajuste futuro seja uma decisão e não um chute.

> Os valores são uma proposta inicial, calculada sobre custos estimados. Precisam ser validados com dados reais de consumo de IA antes de virarem compromisso comercial.

## Regra do catálogo: só o que a plataforma entrega sozinha

O negócio precisa funcionar sem depender de ninguém da equipe. Por isso o catálogo só tem o que é autoatendimento de ponta a ponta. Saíram da venda:

- **Aulas online ao vivo** (Turma Online e Aula Individual): dependiam de professor e de combinar agenda.
- **Kit Arduino no PRO anual** e o kit avulso: dependiam de compra, estoque e envio.
- **Formação de implantação, cadastro de turmas pela equipe, acompanhamento e relatório** no Pacote Escola: viraram **consultoria**, vendida à parte, com conversa agendada em `/contato`. É a única linha do negócio que deveria envolver pessoa.

> Pendência: o Pacote Escola ainda tem dois passos manuais no código — a criação do acesso institucional (o painel novo não cria o documento da escola) e a ativação depois do pagamento (`paid_pending_activation` → `active`, feita no painel de administração). Além disso, a conta de professor vinculada a uma escola contratada não recebe o PRO automaticamente: IA sem limite e trilhas completas hoje dependem de assinatura individual ou de liberação manual.

O raciocínio de custo dos itens retirados fica registrado no fim do documento, para o caso de voltarem.

## Professor autônomo

| Plano | Preço | O que entrega |
|---|---|---|
| Gratuito | R$ 0 | 3 gerações de IA, 1º módulo de cada trilha, biblioteca e quiz |
| Professor PRO | R$ 39,90/mês | IA ilimitada com a chave da Izicode, trilhas completas |
| PRO Anual | R$ 397/ano | Tudo do PRO, com 2 meses grátis frente ao mensal |

### Por que R$ 397 no anual

Doze mensalidades custam 12 × R$ 39,90 = **R$ 478,80**. R$ 397 equivale a R$ 33,08/mês — cerca de 10 mensalidades (10 × R$ 39,90 = R$ 399) — e economiza R$ 81,80 no ano. É um desconto real e legível ("2 meses grátis"), pago adiantado em um único Pix.

Sem kit, o custo do plano anual é só a IA: R$ 397 − ~R$ 60 (IA no ano) deixa cerca de **R$ 337 de margem bruta**.

### Custo de IA

Os modelos Flash do Gemini são baratos por chamada. Um professor intenso deve ficar bem abaixo de **R$ 10/mês**. O risco não é o custo médio, é o abuso — daí o limite gratuito ser aplicado no servidor (`aiUsageCount`), não no navegador.

## Escola — base + assentos

| Item | Valor |
|---|---|
| Base mensal | R$ 249 (inclui 3 professores e 60 alunos) |
| Professor adicional | R$ 19/mês |
| Aluno adicional | R$ 2,50/mês |

A base cobre o que existe independentemente do tamanho: plataforma e gestão de turmas. Os assentos cobrem o que cresce com o uso. Formação docente e implantação presenciais não estão no preço: são consultoria, orçada à parte.

Exemplos:

| Escola | Cálculo | Mensal |
|---|---|---|
| Pequena (3 prof., 60 alunos) | base | R$ 249 |
| Média (5 prof., 120 alunos) | 249 + 2×19 + 60×2,50 | R$ 437 |
| Grande (10 prof., 400 alunos) | 249 + 7×19 + 340×2,50 | R$ 1.232 |

O aluno adicional é deliberadamente barato: é o número que mais cresce, e um preço por aluno alto torna a proposta inviável para escola brasileira de porte médio. A margem vem do volume e da base.

**Demonstração antes da contratação:** a escola recebe um código e navega por tudo, mas `schools/{id}.plan` fica em `demo` e a criação de turmas é bloqueada — e o bloqueio está na regra do Firestore, não só na interface.

## Fora de venda — registro do raciocínio

Estes itens não são mais vendidos (ver a regra do catálogo, no início). O texto fica como histórico.

### Aulas online ao vivo

Eram dois planos para famílias: Turma Online (R$ 149/mês, 4 aulas de 60 min, até 8 alunos) e Aula Individual (R$ 399/mês, 4 aulas de 50 min). O custo principal era a hora do professor, entre R$ 60 e R$ 80 por aula: a turma se pagava a partir de 3 alunos e a individual tinha margem estreita. Saíram porque cada venda criava uma obrigação de agenda para uma pessoa.

A conta de responsável e os perfis de criança continuam na plataforma. O servidor recusa cobranças novas desses planos (`foraDeVenda` em `functions/index.js`), mas ainda libera as antigas que estiverem pendentes.

### Kit Arduino no plano anual

Um kit básico entregue custava por volta de **R$ 120** (R$ 80–110 de material, R$ 25–40 de frete). No anual, R$ 397 − R$ 120 − ~R$ 60 de IA deixava cerca de R$ 217 de margem; no mensal de R$ 39,90, o kit consumiria três meses de receita. Saiu porque comprar, estocar e enviar não é autoatendimento.
