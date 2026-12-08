/**
 * Webhook do Cal.com — assinatura e leitura do evento, sem Firestore.
 *
 * O Cal.com assina cada entrega com HMAC-SHA256 do corpo CRU usando o
 * segredo cadastrado no webhook, e manda o resultado em hexadecimal no
 * cabeçalho `X-Cal-Signature-256`.
 */

const crypto = require('crypto');

/**
 * A assinatura confere?
 *
 * Falha fechada: sem segredo, sem cabeçalho ou sem corpo, a resposta é
 * não. Um webhook aberto deixaria qualquer pessoa marcar reunião falsa em
 * qualquer lead e disparar aviso para a equipe.
 *
 * `corpoCru` precisa ser exatamente o que chegou (req.rawBody).
 * Reserializar o JSON muda espaços e ordem de chaves, e a conta nunca bate.
 */
function assinaturaCalValida(corpoCru, cabecalho, segredo) {
    if (!segredo || !cabecalho || corpoCru == null) return false;
    const corpo = Buffer.isBuffer(corpoCru) ? corpoCru : Buffer.from(String(corpoCru), 'utf8');
    if (corpo.length === 0) return false;

    // Aceita o valor puro e também com o prefixo "sha256=".
    const recebida = String(cabecalho).trim().toLowerCase().replace(/^sha256=/, '');
    if (!/^[0-9a-f]{64}$/.test(recebida)) return false;

    const esperada = crypto.createHmac('sha256', String(segredo)).update(corpo).digest('hex');
    // Tempo constante: com === o tempo de resposta entrega quantos
    // caracteres iniciais já batem.
    return crypto.timingSafeEqual(Buffer.from(recebida, 'utf8'), Buffer.from(esperada, 'utf8'));
}

const STATUS_POR_EVENTO = {
    BOOKING_CREATED: 'agendada',
    BOOKING_RESCHEDULED: 'reagendada',
    BOOKING_CANCELLED: 'cancelada'
};

function texto(valor, max = 200) {
    if (valor == null) return '';
    // As respostas do formulário do Cal.com vêm ora como texto, ora como
    // { value, label }.
    const bruto = typeof valor === 'object' ? (valor.value != null ? valor.value : '') : valor;
    return String(bruto).replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * Tira do corpo do webhook só o que interessa. Devolve null para evento
 * que não tratamos ou que não traz o e-mail de quem agendou — sem e-mail
 * não há como achar o lead.
 */
function lerEventoCal(corpo) {
    const evento = corpo && corpo.triggerEvent;
    const status = STATUS_POR_EVENTO[evento];
    if (!status) return null;

    const p = (corpo && corpo.payload) || {};
    const participante = (Array.isArray(p.attendees) && p.attendees[0]) || {};
    const respostas = p.responses || {};

    const email = texto(participante.email || respostas.email, 254).toLowerCase();
    if (!email || !email.includes('@')) return null;

    const inicioMs = Date.parse(p.startTime);
    const fimMs = Date.parse(p.endTime);

    return {
        evento,
        status,
        email,
        nome: texto(participante.name || respostas.name, 100),
        inicioMs: Number.isFinite(inicioMs) ? inicioMs : null,
        fimMs: Number.isFinite(fimMs) ? fimMs : null,
        calUid: texto(p.uid, 100) || null,
        titulo: texto(p.title || p.eventTitle, 200),
        // Identificadores das perguntas da agenda, os mesmos que o site
        // preenche pela URL.
        respostas: {
            telefone: texto(respostas.telefone),
            escola: texto(respostas.escola),
            cargo: texto(respostas.cargo),
            cidade: texto(respostas.cidade),
            alunos: texto(respostas.alunos),
            estrutura: texto(respostas.estrutura),
            prazo: texto(respostas.prazo)
        }
    };
}

module.exports = { assinaturaCalValida, lerEventoCal, STATUS_POR_EVENTO };
