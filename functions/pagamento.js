/**
 * Aplicação de um pagamento confirmado — numa transação só.
 *
 * Três caminhos chamam isto, e podem chamar AO MESMO TEMPO para o mesmo
 * pagamento: o webhook da AbacatePay, a conferência da tela (confirmPayment)
 * e a reconciliação agendada. Antes, cada um lia o status fora de transação,
 * via "pending" e aplicava: dois caminhos juntos liberavam o plano duas vezes,
 * contavam o cupom duas vezes e criavam dois leads para a equipe.
 *
 * Agora o status é lido DENTRO da transação. A primeira que gravar "paid"
 * vence; as outras são refeitas pelo Firestore (o documento mudou desde a
 * leitura), leem "paid" e saem sem escrever nada.
 *
 * O Firestore entra por injeção (`db` e `FieldValue`), para o teste rodar
 * com `node --test` e um banco falso, sem emulador.
 *
 * A diferença de tratamento entre professor e escola é regra de negócio:
 *  - professor: pagou, liberou;
 *  - escola: pagou, NÃO liberou — fica 'paid_pending_activation' e entra na
 *    fila de suporte, porque contrato com instituição envolve nota, dados de
 *    menores e assentos combinados, que a equipe confere.
 */

const { idDeDocumentoValido } = require('./ids');

/**
 * @param {object} p
 * @param {FirebaseFirestore.Firestore} p.db
 * @param {typeof FirebaseFirestore.FieldValue} p.FieldValue
 * @param {FirebaseFirestore.DocumentReference} p.pagamentoRef
 * @param {object} p.dadosPagamento  dados conhecidos por quem chama. Se o
 *   documento já existir, o que está gravado nele prevalece; se não existir
 *   (pagamento reconstruído pelo webhook), ele é criado com estes dados.
 * @returns {Promise<{ jaAplicado: boolean, tipo: string|undefined }>}
 */
async function aplicarPagamento({ db, FieldValue, pagamentoRef, dadosPagamento }) {
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(pagamentoRef);
        const gravado = snap.exists ? (snap.data() || {}) : null;
        const p = gravado || dadosPagamento || {};

        if (p.status === 'paid') {
            return { jaAplicado: true, tipo: p.tipo };
        }

        const agora = FieldValue.serverTimestamp();

        if (p.tipo === 'escola') {
            if (p.schoolId && idDeDocumentoValido(p.schoolId)) {
                tx.set(db.collection('schools').doc(p.schoolId), {
                    // 'paid_pending_activation', e não 'active': quem libera a
                    // gestão de turmas é a equipe, depois de validar a escola.
                    plan: 'paid_pending_activation',
                    paidAt: agora,
                    paymentProvider: 'abacatepay',
                    contractedSeats: p.seats || null
                }, { merge: true });
            }

            // Fila de suporte. O id do lead deriva do pagamento: mesmo que a
            // transação seja refeita, é sempre o mesmo documento.
            tx.set(db.collection('leads').doc(`pagamento_${pagamentoRef.id}`), {
                name: p.schoolName || p.email || 'Escola',
                email: p.email || null,
                schoolId: p.schoolId || null,
                paymentId: pagamentoRef.id,
                role: 'school',
                goal: 'activation',
                plano: 'escola',
                source: 'pagamento:escola',
                message:
                    'Pagamento do Pacote Escola confirmado. Validar a instituição e ' +
                    'liberar a chave de acesso da escola.',
                status: 'new',
                priority: 'high',
                createdAt: agora
            });
        } else if (p.uid && idDeDocumentoValido(p.uid)) {
            // Pelo uid, não pelo e-mail: o e-mail no checkout pode ser outro.
            tx.set(db.collection('users').doc(p.uid), {
                subscription: {
                    plan: 'pro',
                    planId: p.plan || null,
                    provider: 'abacatepay',
                    activatedAt: agora
                }
            }, { merge: true });
        } else {
            throw new Error('Pagamento sem uid e sem schoolId — nada a liberar.');
        }

        // O uso do cupom conta junto com o "pago", na mesma transação.
        if (p.coupon && idDeDocumentoValido(p.coupon)) {
            tx.set(db.collection('coupons').doc(p.coupon), {
                usos: FieldValue.increment(1),
                ultimoUsoEm: agora
            }, { merge: true });
        }

        tx.set(
            pagamentoRef,
            gravado ? { status: 'paid', paidAt: agora } : { ...p, status: 'paid', paidAt: agora },
            { merge: true }
        );

        return { jaAplicado: false, tipo: p.tipo };
    });
}

/**
 * Id do pagamento reconstruído pelo webhook (cobrança feita fora do
 * checkout). Determinístico pelo billingId: dois webhooks repetidos da mesma
 * cobrança caem no mesmo documento, em vez de criar dois pagamentos.
 * Sem billingId utilizável devolve null (quem chama gera um id novo).
 */
function idDoPagamentoReconstruido(billingId) {
    if (!billingId) return null;
    const id = `abacate_${String(billingId)}`;
    return idDeDocumentoValido(id) ? id : null;
}

module.exports = { aplicarPagamento, idDoPagamentoReconstruido };
