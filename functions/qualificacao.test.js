// Rodar com: node --test (na pasta functions)
const test = require('node:test');
const assert = require('node:assert/strict');
const q = require('./qualificacao');

const bom = { cargo: 'direcao', alunos: '151_400', prazo: 'ate_3_meses' };

test('qualifica cargo de decisão, mais de 150 alunos e prazo definido', () => {
    assert.deepEqual(q.qualificarLead(bom), { qualificado: true, motivos: [] });
    assert.equal(q.qualificarLead({ ...bom, cargo: 'coordenacao', alunos: 'mais_800', prazo: 'proximo_ano' }).qualificado, true);
});

test('recusa e diz o motivo de cada critério', () => {
    assert.deepEqual(q.qualificarLead({ ...bom, cargo: 'professor' }).motivos, ['cargo']);
    assert.deepEqual(q.qualificarLead({ ...bom, alunos: 'ate_150' }).motivos, ['alunos']);
    assert.deepEqual(q.qualificarLead({ ...bom, prazo: 'sem_previsao' }).motivos, ['prazo']);
    assert.deepEqual(q.qualificarLead({}).motivos, ['cargo', 'alunos', 'prazo']);
    assert.deepEqual(q.qualificarLead(null).motivos, ['cargo', 'alunos', 'prazo']);
});

test('valor desconhecido conta como não atendido', () => {
    assert.equal(q.qualificarLead({ ...bom, cargo: 'rei' }).qualificado, false);
    assert.equal(q.qualificarLead({ ...bom, alunos: '9999' }).qualificado, false);
});

test('rotuloDe devolve o rótulo ou vazio', () => {
    assert.equal(q.rotuloDe(q.CARGOS, 'direcao'), 'Direção');
    assert.equal(q.rotuloDe(q.PRAZOS, 'proximo_ano'), 'No próximo ano letivo');
    assert.equal(q.rotuloDe(q.ESTRUTURAS, 'inexistente'), '');
});

test('as listas não têm valores repetidos', () => {
    for (const lista of [q.CARGOS, q.FAIXAS_ALUNOS, q.ESTRUTURAS, q.PRAZOS]) {
        const valores = lista.map((o) => o.valor);
        assert.equal(new Set(valores).size, valores.length);
    }
});
