# Plano da reestruturação do Izicode Edu Portal

Base: branch `reestruturacao/v2` (8cdf0be), que junta as 6 frentes de 07/12 sobre o histórico limpo do `main` (23c5bea).
Diagnóstico de 08/12/2026 (auditoria de fluxos, regras, desempenho e testes). Prioridade: segurança das regras e o funil de **escolas**, que fecham contrato de 2027 entre dezembro e fevereiro.

## Achado central
Os módulos da reestruturação (`vigencia.js`, `escola.js`, `cal.js` e os e-mails de vencimento, escola criada e reunião) existem, mas **não estão ligados** ao `functions/index.js`. Hoje, em produção:
- o PRO mensal vira vitalício (não existe vencimento);
- a escola não consegue se criar nem contratar sozinha, e o professor da escola não recebe o PRO;
- o login do aluno pelo código da turma não funciona do começo ao fim.

## Brechas críticas (existem também no site no ar)
1. Qualquer conta pode criar uma escola já "ativa", sem pagar (`firestore.rules`, coleção `schools`).
2. Qualquer conta pode zerar o próprio contador de IA grátis (`aiUsageCount`) e usar a IA da Izicode sem limite.
3. PRO mensal sem vencimento.
4. Pagamento aplicado sem transação: webhook, confirmação e reconciliação podem aplicá-lo em dobro.

## Fases

| Fase | Objetivo | Itens principais | Pronto quando | Esforço |
|---|---|---|---|---|
| **1. Fechar as brechas** | Ninguém ganha plano ou IA sem pagar | Regra de `users` com lista de campos permitidos; `schools` criada só com `plan=demo` e `adminId=uid` (ou por função); `studentProgress` aceitando o token do aluno; `email_verified` no dono; `aplicarPagamento` em transação; reserva do webhook pelo e-mail do Auth; `firestore.indexes.json` versionado | Testes de regra novos passam no emulador | P (2–3 dias) |
| **6. CI de verdade** (junto com a 1) | Nada publica sem teste | Lint, `tsc`, `node --test` e regras no emulador antes do deploy; actions fixadas por versão | O workflow falha quando um teste falha | P (1–2 dias) |
| **2. Funil da escola em autoatendimento** | Gestor cria a escola, testa, paga e usa sozinho | Função `criarEscola` (códigos PRF/ALU, e-mail de boas-vindas); tela de criação no onboarding do gestor; turma com `sectionCode`; cadastro de alunos com palavra secreta e cartaz; assentos dando PRO aos professores | Teste ponta a ponta no emulador: gestor → escola demo → Pix (sandbox) → turma → aluno entra pelo código | G (1,5–2 semanas) |
| **3. Vigência e renovação** | Assinatura com data de vencimento | `paidUntil` no pagamento (renovação antecipada soma); rotina diária com avisos D-5, D-1 e D+3 e rebaixamento; vigência checada no servidor; tela "Sua assinatura" com vencimento e botão Renovar; reembolso; atualizar o plano na tela logo após pagar | Testes de `vigencia.js` e da rotina | M (1 semana) |
| **4. Crianças e LGPD** | Proteger alunos | Limite de tentativas e App Check no login por código; senha de 2 figuras; perfil público separado (fim do `sameSchool` que expõe e-mails); App Check em `leads` | Testes de regra e de função | M (3–5 dias) |
| **5. Desempenho e limpeza** | Site leve e uma versão só | Carregar rotas sob demanda (JS inicial de 1,18 MB para < 300 KB); imagens em WebP; paginação no admin e na escola; conteúdo pago da Academia fora do JS público; aposentar as páginas estáticas duplicadas com redirect; migrar `functions.config()` e o Node | Lighthouse > 85 no celular | M (1 semana) |

Ordem de trabalho: **1 + 6 → 2 → 3 → 4 → 5**. A fase 1 corrige brechas que estão no ar e deve ser publicada assim que testada, com o OK do Rogério.

## Decisões do Rogério
1. Ativação da escola depois do Pix: automática (recomendado) ou manual?
2. Escola paga mensal por Pix, ou também semestral ou anual? Boleto e nota fiscal?
3. Assentos limitam de fato (bloqueia o 61º aluno) ou geram cobrança adicional?
4. Professores da escola recebem PRO completo? Teto de uso de IA por escola?
5. Aluno: só código da turma com palavra secreta (recomendado, LGPD) ou também conta Google?
6. O perfil "Responsável" continua? Hoje não tem proposta de valor.
7. Plano grátis: manter a chave do Gemini do próprio professor ou dar N mensagens com a chave da Izicode?
8. Carência para os PRO atuais na migração para o vencimento (30 dias?) e política de reembolso.
9. Proteger o conteúdo pago da Academia agora?
10. Posso desligar as páginas antigas (dashboard, portal, school-management…)? Alguma escola ainda usa?
