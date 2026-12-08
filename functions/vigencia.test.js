// Rodar com: node --test (na pasta functions)
const test = require('node:test');
const assert = require('node:assert/strict');
const v = require('./vigencia');

const DIA = v.DIA_MS;
const utc = (a, m, d) => Date.UTC(a, m - 1, d);

test('paraMs aceita Timestamp, Date, número, ISO e {seconds}; o resto vira null', () => {
    assert.equal(v.paraMs({ toMillis: () => 123 }), 123);
    assert.equal(v.paraMs(new Date(1000)), 1000);
    assert.equal(v.paraMs(5), 5);
    assert.equal(v.paraMs('2026-12-08T00:00:00Z'), utc(2026, 12, 8));
    assert.equal(v.paraMs({ seconds: 2 }), 2000);
    assert.equal(v.paraMs(null), null);
    assert.equal(v.paraMs(undefined), null);
    assert.equal(v.paraMs(NaN), null);
    assert.equal(v.paraMs('não é data'), null);
    assert.equal(v.paraMs(new Date('x')), null);
    assert.equal(v.paraMs({}), null);
});

test('só o anual compra 12 meses', () => {
    assert.equal(v.mesesDoPlano('pro_anual'), 12);
    assert.equal(v.mesesDoPlano('pro_mensal'), 1);
    assert.equal(v.mesesDoPlano('escola'), 1);
    assert.equal(v.mesesDoPlano(undefined), 1);
});

test('somarMeses respeita o fim do mês', () => {
    assert.equal(v.somarMeses(utc(2027, 1, 31), 1), utc(2027, 2, 28));
    assert.equal(v.somarMeses(utc(2028, 1, 31), 1), utc(2028, 2, 29));
    assert.equal(v.somarMeses(utc(2026, 12, 15), 1), utc(2027, 1, 15));
    assert.equal(v.somarMeses(utc(2026, 3, 31), 12), utc(2027, 3, 31));
});

test('calcularPaidUntil: renovação antecipada soma ao vencimento; vencida conta de agora', () => {
    const agora = utc(2026, 12, 8);
    assert.equal(v.calcularPaidUntil({ atualMs: utc(2026, 12, 20), agoraMs: agora, meses: 1 }), utc(2027, 1, 20));
    assert.equal(v.calcularPaidUntil({ atualMs: utc(2026, 11, 1), agoraMs: agora, meses: 1 }), utc(2027, 1, 8));
    assert.equal(v.calcularPaidUntil({ atualMs: null, agoraMs: agora, meses: 12 }), utc(2027, 12, 8));
});

test('dentroDaVigencia conta a carência e trata "sem data" como vigente', () => {
    const venc = utc(2026, 12, 10);
    assert.equal(v.dentroDaVigencia(null, venc), true);
    assert.equal(v.dentroDaVigencia(venc, venc), true);
    assert.equal(v.dentroDaVigencia(venc, venc + v.TOLERANCIA_DIAS * DIA), true);
    assert.equal(v.dentroDaVigencia(venc, venc + v.TOLERANCIA_DIAS * DIA + 1), false);
});

test('assinaturaVigente: só conta plano pago e dentro do prazo', () => {
    const agora = utc(2026, 12, 8);
    assert.equal(v.assinaturaVigente(null, agora), false);
    assert.equal(v.assinaturaVigente({ subscription: { plan: 'free' } }, agora), false);
    assert.equal(v.assinaturaVigente({ subscription: { plan: 'pro' } }, agora), true);
    assert.equal(v.assinaturaVigente({ role: 'professor-pro' }, agora), true);
    assert.equal(v.assinaturaVigente({ subscription: { plan: 'pro', paidUntil: agora - 10 * DIA } }, agora), false);
    assert.equal(v.assinaturaVigente({ subscription: { plan: 'pro', paidUntil: { toMillis: () => agora + DIA } } }, agora), true);
});

test('escolaVigente: só active e dentro do prazo', () => {
    const agora = utc(2026, 12, 8);
    assert.equal(v.escolaVigente(null, agora), false);
    assert.equal(v.escolaVigente({ plan: 'demo' }, agora), false);
    assert.equal(v.escolaVigente({ plan: 'paid_pending_activation' }, agora), false);
    assert.equal(v.escolaVigente({ plan: 'active' }, agora), true);
    assert.equal(v.escolaVigente({ plan: 'active', paidUntil: agora - 4 * DIA }, agora), false);
});

test('decidirRotina: migração, avisos D-5, D-1, D+3 e rebaixamento', () => {
    const agora = utc(2026, 12, 8);
    assert.deepEqual(v.decidirRotina({ paidUntilMs: null, agoraMs: agora, enviados: [] }), { acao: 'migrar', aviso: 'migracao' });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: null, agoraMs: agora, enviados: ['migracao'] }), { acao: 'migrar', aviso: null });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora + 10 * DIA, agoraMs: agora }), { acao: null, aviso: null });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora + 5 * DIA, agoraMs: agora, enviados: [] }), { acao: null, aviso: 'd-5' });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora + 5 * DIA, agoraMs: agora, enviados: ['d-5'] }), { acao: null, aviso: null });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora + DIA, agoraMs: agora, enviados: ['d-5'] }), { acao: null, aviso: 'd-1' });
    // Vencido, ainda na carência: nenhum aviso novo, nenhuma ação.
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora - DIA, agoraMs: agora, enviados: ['d-5', 'd-1'] }), { acao: null, aviso: null });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora - 3 * DIA, agoraMs: agora, enviados: ['d-1'] }), { acao: 'rebaixar', aviso: 'd+3' });
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora - 30 * DIA, agoraMs: agora, enviados: ['d+3'] }), { acao: 'rebaixar', aviso: null });
    // enviados inválido não quebra.
    assert.deepEqual(v.decidirRotina({ paidUntilMs: agora + 2 * DIA, agoraMs: agora, enviados: 'lixo' }), { acao: null, aviso: 'd-5' });
});

test('migração dá DIAS_MIGRACAO dias', () => {
    assert.equal(v.paidUntilDeMigracao(1000), 1000 + v.DIAS_MIGRACAO * DIA);
});
