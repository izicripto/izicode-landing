/**
 * Vigência de assinatura — a conta de datas, sem Firestore no meio.
 *
 * Tudo aqui é função pura (entra número, sai número) para poder ser testado
 * com `node --test` sem emulador. Quem lê e grava no banco é o index.js.
 *
 * Regras de negócio que moram neste arquivo:
 *
 *  - cada pagamento compra um período: 1 mês (PRO mensal e escola) ou
 *    12 meses (PRO anual). Não existe cobrança automática: renovar é pagar
 *    um novo Pix;
 *  - renovar antes de vencer não perde dias: o período novo é somado ao
 *    vencimento atual, não à data do pagamento;
 *  - depois do vencimento há TOLERANCIA_DIAS de carência antes de o acesso
 *    ser encerrado;
 *  - avisos em D-5, D-1 e D+3, cada um no máximo uma vez por ciclo.
 */

const DIA_MS = 24 * 60 * 60 * 1000;

/** Dias de carência entre o vencimento e o encerramento do acesso.
 *  Espelhado em app/src/lib/vigencia.ts e em isSchoolPlanActive() nas
 *  regras do Firestore — se mudar aqui, mude nos três. */
const TOLERANCIA_DIAS = 3;

/** Prazo dado a contas pagas antigas, que nunca tiveram vencimento. */
const DIAS_MIGRACAO = 30;

/**
 * Converte o que vier do Firestore (Timestamp, Date, número, ISO) em
 * milissegundos. Valor ausente ou ilegível vira null — nunca NaN, que
 * passaria calado por comparações e viraria "nunca vence".
 */
function paraMs(valor) {
    if (valor == null) return null;
    if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
    if (typeof valor.toMillis === 'function') return valor.toMillis();
    if (valor instanceof Date) return Number.isFinite(valor.getTime()) ? valor.getTime() : null;
    if (typeof valor === 'string') {
        const ms = Date.parse(valor);
        return Number.isFinite(ms) ? ms : null;
    }
    if (typeof valor.seconds === 'number') return valor.seconds * 1000;
    return null;
}

/** Quantos meses o plano compra. Só o anual compra 12; todo o resto, 1. */
function mesesDoPlano(plan) {
    return plan === 'pro_anual' ? 12 : 1;
}

/**
 * Soma meses de calendário. 31/jan + 1 mês = 28 (ou 29) de fevereiro, e
 * não 3 de março: quem paga no dia 31 não pode ganhar nem perder dias por
 * causa do tamanho do mês seguinte.
 */
function somarMeses(ms, meses) {
    const d = new Date(ms);
    const dia = d.getUTCDate();
    const alvo = new Date(ms);
    alvo.setUTCDate(1);
    alvo.setUTCMonth(alvo.getUTCMonth() + meses);
    const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
    alvo.setUTCDate(Math.min(dia, ultimoDia));
    return alvo.getTime();
}

/**
 * Novo vencimento depois de um pagamento.
 *
 * `atualMs` é o vencimento que a conta tem hoje (ou null). Só conta se
 * ainda estiver no futuro: renovação antecipada soma a partir dele;
 * renovação depois de vencido começa a contar de agora.
 */
function calcularPaidUntil({ atualMs, agoraMs, meses }) {
    const base = atualMs != null && atualMs > agoraMs ? atualMs : agoraMs;
    return somarMeses(base, meses);
}

/**
 * O período pago ainda vale (contando a carência)?
 *
 * Sem vencimento gravado (null) responde true: são as contas pagas de
 * antes desta regra, que continuam com acesso até a rotina diária dar a
 * elas um vencimento. Não é brecha — quem grava o plano pago é só o
 * servidor, então "pago e sem data" só existe para conta antiga ou
 * liberada por um admin.
 */
function dentroDaVigencia(paidUntilMs, agoraMs) {
    if (paidUntilMs == null) return true;
    return agoraMs <= paidUntilMs + TOLERANCIA_DIAS * DIA_MS;
}

/** A conta tem PRO pago e vigente? (Não olha escola nem conta de admin.) */
function assinaturaVigente(userData, agoraMs) {
    if (!userData) return false;
    const pago = userData.role === 'professor-pro' || (userData.subscription && userData.subscription.plan === 'pro');
    if (!pago) return false;
    return dentroDaVigencia(paraMs(userData.subscription && userData.subscription.paidUntil), agoraMs);
}

/** A escola está contratada e dentro do período pago? */
function escolaVigente(escola, agoraMs) {
    if (!escola || escola.plan !== 'active') return false;
    return dentroDaVigencia(paraMs(escola.paidUntil), agoraMs);
}

/**
 * O que a rotina diária deve fazer com uma conta (ou escola) paga.
 *
 * Devolve { acao, aviso }:
 *   acao  'migrar'   — paga e sem vencimento: ganha DIAS_MIGRACAO dias
 *         'rebaixar' — passou da carência: encerra o acesso
 *         null       — nada a mudar
 *   aviso 'migracao' | 'd-5' | 'd-1' | 'd+3' | null — e-mail a enviar
 *
 * `enviados` é a lista de avisos já mandados NESTE ciclo (o servidor zera
 * a lista a cada pagamento). No máximo um aviso por execução, e o mais
 * recente vence: se a rotina ficou parada e a conta já está a um dia do
 * vencimento, não faz sentido mandar o de cinco dias junto.
 */
function decidirRotina({ paidUntilMs, agoraMs, enviados }) {
    const ja = Array.isArray(enviados) ? enviados : [];
    if (paidUntilMs == null) {
        return { acao: 'migrar', aviso: ja.includes('migracao') ? null : 'migracao' };
    }

    const restante = paidUntilMs - agoraMs;
    let aviso = null;
    let acao = null;

    if (restante <= -TOLERANCIA_DIAS * DIA_MS) {
        acao = 'rebaixar';
        aviso = 'd+3';
    } else if (restante <= 1 * DIA_MS) {
        aviso = 'd-1';
    } else if (restante <= 5 * DIA_MS) {
        aviso = 'd-5';
    }

    if (aviso && ja.includes(aviso)) aviso = null;
    return { acao, aviso };
}

/** Vencimento dado na migração de uma conta paga antiga. */
function paidUntilDeMigracao(agoraMs) {
    return agoraMs + DIAS_MIGRACAO * DIA_MS;
}

module.exports = {
    DIA_MS,
    TOLERANCIA_DIAS,
    DIAS_MIGRACAO,
    paraMs,
    mesesDoPlano,
    somarMeses,
    calcularPaidUntil,
    dentroDaVigencia,
    assinaturaVigente,
    escolaVigente,
    decidirRotina,
    paidUntilDeMigracao
};
