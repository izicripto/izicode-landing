// Rodar com: node --test (na pasta functions)
//
// aplicarPagamento com um Firestore falso, em memória, que imita o essencial
// da transação do Firestore: a leitura guarda a versão do documento e, no
// commit, se alguém gravou nele desde então, a transação é refeita.
const test = require('node:test');
const assert = require('node:assert/strict');
const { aplicarPagamento, idDoPagamentoReconstruido } = require('./pagamento');

const SERVER_TS = Symbol('serverTimestamp');

const FieldValue = {
    serverTimestamp: () => SERVER_TS,
    increment: (n) => ({ __increment: n })
};

function mesclar(atual, novo) {
    const saida = { ...(atual || {}) };
    for (const [k, v] of Object.entries(novo)) {
        if (v && typeof v === 'object' && '__increment' in v) {
            saida[k] = (typeof saida[k] === 'number' ? saida[k] : 0) + v.__increment;
        } else if (v && typeof v === 'object' && !Array.isArray(v) && v !== SERVER_TS) {
            saida[k] = mesclar(saida[k], v);
        } else {
            saida[k] = v === SERVER_TS ? 'agora' : v;
        }
    }
    return saida;
}

function bancoFalso() {
    const docs = new Map(); // caminho -> { dados, versao }
    let tentativas = 0;
    const pausa = () => new Promise((r) => setImmediate(r));

    const ref = (colecao, id) => ({ id, path: `${colecao}/${id}` });

    const db = {
        docs,
        get tentativas() { return tentativas; },
        collection: (nome) => ({ doc: (id) => ref(nome, id) }),
        dados: (caminho) => docs.get(caminho)?.dados,
        async runTransaction(fn) {
            for (let i = 0; i < 10; i++) {
                tentativas++;
                const lidas = new Map();
                const escritas = [];
                const tx = {
                    async get(r) {
                        await pausa(); // deixa as outras transações intercalarem
                        const d = docs.get(r.path);
                        lidas.set(r.path, d ? d.versao : 0);
                        return { exists: !!d, data: () => (d ? { ...d.dados } : undefined) };
                    },
                    set(r, dados, opcoes) {
                        escritas.push({ r, dados, merge: !!(opcoes && opcoes.merge) });
                    }
                };
                const resultado = await fn(tx);
                await pausa();
                const conflito = [...lidas].some(([c, v]) => (docs.get(c)?.versao || 0) !== v);
                if (conflito) continue;
                for (const { r, dados, merge } of escritas) {
                    const atual = docs.get(r.path);
                    const base = merge ? atual?.dados : {};
                    docs.set(r.path, { dados: mesclar(base, dados), versao: (atual?.versao || 0) + 1 });
                }
                return resultado;
            }
            throw new Error('transação abortada: conflitos demais');
        }
    };
    return db;
}

function semear(db, caminho, dados) {
    db.docs.set(caminho, { dados, versao: 1 });
}

const pagamentoPro = { uid: 'U1', plan: 'pro_mensal', tipo: 'assinatura', coupon: 'PROMO10', status: 'pending' };

test('aplica o PRO, marca pago e conta o cupom uma vez', async () => {
    const db = bancoFalso();
    semear(db, 'payments/P1', { ...pagamentoPro });
    semear(db, 'coupons/PROMO10', { usos: 2 });

    const r = await aplicarPagamento({ db, FieldValue, pagamentoRef: db.collection('payments').doc('P1'), dadosPagamento: pagamentoPro });

    assert.equal(r.jaAplicado, false);
    assert.equal(db.dados('payments/P1').status, 'paid');
    assert.equal(db.dados('users/U1').subscription.plan, 'pro');
    assert.equal(db.dados('users/U1').subscription.planId, 'pro_mensal');
    assert.equal(db.dados('coupons/PROMO10').usos, 3);
});

test('repetido depois de pago não faz nada', async () => {
    const db = bancoFalso();
    semear(db, 'payments/P1', { ...pagamentoPro });
    semear(db, 'coupons/PROMO10', { usos: 0 });
    const pagamentoRef = db.collection('payments').doc('P1');

    await aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento: pagamentoPro });
    // Quem chama pode ter lido o pagamento antes como 'pending': o que vale é o gravado.
    const r = await aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento: pagamentoPro });

    assert.equal(r.jaAplicado, true);
    assert.equal(db.dados('coupons/PROMO10').usos, 1);
});

test('webhook, confirmPayment e reconciliação ao mesmo tempo aplicam uma vez só', async () => {
    const db = bancoFalso();
    semear(db, 'payments/P1', { ...pagamentoPro });
    semear(db, 'coupons/PROMO10', { usos: 0 });
    const pagamentoRef = db.collection('payments').doc('P1');

    const resultados = await Promise.all([1, 2, 3].map(() =>
        aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento: { ...pagamentoPro } })));

    assert.equal(resultados.filter((r) => !r.jaAplicado).length, 1);
    assert.equal(resultados.filter((r) => r.jaAplicado).length, 2);
    assert.equal(db.dados('coupons/PROMO10').usos, 1);
    assert.ok(db.tentativas > 3, 'as transações concorrentes devem ter sido refeitas');
});

test('escola: fica aguardando ativação e gera um lead só, mesmo com chamadas simultâneas', async () => {
    const db = bancoFalso();
    const pagamentoEscola = {
        uid: 'G1', tipo: 'escola', schoolId: 'SC1', schoolName: 'Escola Um', email: 'g@e.com',
        seats: { professores: 5, alunos: 100 }, status: 'pending'
    };
    semear(db, 'payments/PE', { ...pagamentoEscola });
    semear(db, 'schools/SC1', { name: 'Escola Um', plan: 'demo', adminId: 'G1' });
    const pagamentoRef = db.collection('payments').doc('PE');

    await Promise.all([1, 2].map(() =>
        aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento: pagamentoEscola })));

    const escola = db.dados('schools/SC1');
    assert.equal(escola.plan, 'paid_pending_activation');
    assert.deepEqual(escola.contractedSeats, { professores: 5, alunos: 100 });
    const leads = [...db.docs.keys()].filter((c) => c.startsWith('leads/'));
    assert.deepEqual(leads, ['leads/pagamento_PE']);
    assert.equal(db.dados('leads/pagamento_PE').priority, 'high');
    // Escola não dá PRO a ninguém pelo pagamento.
    assert.equal(db.dados('users/G1'), undefined);
});

test('o que está gravado no pagamento prevalece sobre o que quem chama mandou', async () => {
    const db = bancoFalso();
    semear(db, 'payments/P1', { uid: 'U1', plan: 'pro_anual', tipo: 'assinatura', status: 'pending' });
    await aplicarPagamento({
        db, FieldValue,
        pagamentoRef: db.collection('payments').doc('P1'),
        dadosPagamento: { uid: 'OUTRO', plan: 'pro_mensal', tipo: 'assinatura', status: 'pending' }
    });
    assert.equal(db.dados('users/OUTRO'), undefined);
    assert.equal(db.dados('users/U1').subscription.planId, 'pro_anual');
});

test('pagamento reconstruído pelo webhook é criado dentro da transação, uma vez', async () => {
    const db = bancoFalso();
    const id = idDoPagamentoReconstruido('bill_123');
    const pagamentoRef = db.collection('payments').doc(id);
    const reconstruido = { uid: 'U9', plan: 'pro_mensal', tipo: 'assinatura', billingId: 'bill_123', status: 'pending' };

    const rs = await Promise.all([1, 2].map(() =>
        aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento: reconstruido })));

    assert.equal(rs.filter((r) => !r.jaAplicado).length, 1);
    const p = db.dados(`payments/${id}`);
    assert.equal(p.status, 'paid');
    assert.equal(p.uid, 'U9');
    assert.equal(p.billingId, 'bill_123');
});

test('id do pagamento reconstruído: determinístico e só com billingId utilizável', () => {
    assert.equal(idDoPagamentoReconstruido('bill_1'), 'abacate_bill_1');
    assert.equal(idDoPagamentoReconstruido('bill_1'), idDoPagamentoReconstruido('bill_1'));
    assert.equal(idDoPagamentoReconstruido(null), null);
    assert.equal(idDoPagamentoReconstruido(''), null);
    assert.equal(idDoPagamentoReconstruido('a/b'), null);
});

test('pagamento sem uid nem escola é recusado e não marca pago', async () => {
    const db = bancoFalso();
    semear(db, 'payments/PX', { tipo: 'assinatura', status: 'pending' });
    await assert.rejects(aplicarPagamento({
        db, FieldValue, pagamentoRef: db.collection('payments').doc('PX'), dadosPagamento: {}
    }), /nada a liberar/);
    assert.equal(db.dados('payments/PX').status, 'pending');
});
