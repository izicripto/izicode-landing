// Rodar com: node --test (na pasta functions)
const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('./escola');

test('gerarCodigo: prefixo do tipo + 5 caracteres do alfabeto sem ambíguos', () => {
    let i = 0;
    const sequencia = (n) => (i++) % n;
    assert.equal(e.gerarCodigo('teacher', sequencia), 'PRFABCDE');
    assert.equal(e.gerarCodigo('student', () => e.ALFABETO.length - 1), 'ALU99999');
    for (let k = 0; k < 200; k++) {
        const c = e.gerarCodigo(k % 2 ? 'student' : 'teacher');
        assert.ok(e.codigoValido(c), c);
        assert.doesNotMatch(c.slice(3), /[O0I1L]/);
    }
    assert.throws(() => e.gerarCodigo('admin'), /desconhecido/);
});

test('codigoValido recusa o que não foi gerado aqui', () => {
    assert.equal(e.codigoValido('PRFABCDE'), true);
    assert.equal(e.codigoValido('ALU23456'), true);
    assert.equal(e.codigoValido('alu23456'), false);
    assert.equal(e.codigoValido('ALU2345'), false);
    assert.equal(e.codigoValido('ALU234567'), false);
    assert.equal(e.codigoValido('ALU0O1IL'), false);
    assert.equal(e.codigoValido('XYZ23456'), false);
    assert.equal(e.codigoValido(null), false);
});

test('normalizarNomeEscola limpa espaços, corta em 120 e recusa vazio', () => {
    assert.equal(e.normalizarNomeEscola('  Escola   Um\n Dois '), 'Escola Um Dois');
    assert.equal(e.normalizarNomeEscola('x'.repeat(200)).length, 120);
    assert.equal(e.normalizarNomeEscola(' a '), null);
    assert.equal(e.normalizarNomeEscola(null), null);
    assert.equal(e.normalizarNomeEscola(undefined), null);
});

test('decidirAssento: quem já está continua; entra se houver vaga; sem vaga, não', () => {
    assert.deepEqual(e.decidirAssento({ ocupantes: ['A'], uid: 'A', limite: 1 }), { temAssento: true, ocupantes: ['A'], mudou: false });
    assert.deepEqual(e.decidirAssento({ ocupantes: ['A'], uid: 'B', limite: 2 }), { temAssento: true, ocupantes: ['A', 'B'], mudou: true });
    assert.deepEqual(e.decidirAssento({ ocupantes: ['A', 'B'], uid: 'C', limite: 2 }), { temAssento: false, ocupantes: ['A', 'B'], mudou: false });
});

test('decidirAssento: o gestor sempre entra; limite inválido vira 1; lista suja é filtrada', () => {
    assert.equal(e.decidirAssento({ ocupantes: ['A', 'B'], uid: 'G', limite: 2, ehGestor: true }).temAssento, true);
    assert.deepEqual(e.decidirAssento({ ocupantes: [], uid: 'A', limite: 'abc' }).ocupantes, ['A']);
    assert.equal(e.decidirAssento({ ocupantes: ['A'], uid: 'B', limite: 0 }).temAssento, false);
    assert.deepEqual(e.decidirAssento({ ocupantes: [null, 3, 'A'], uid: 'B', limite: 5 }).ocupantes, ['A', 'B']);
    assert.deepEqual(e.decidirAssento({ ocupantes: undefined, uid: 'A', limite: 3 }).ocupantes, ['A']);
});
