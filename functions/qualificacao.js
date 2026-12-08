/**
 * Qualificação do lead de escola — regra pura, sem Firestore.
 *
 * Decide uma coisa só: este contato vale uma reunião de diagnóstico com
 * alguém da equipe, ou a escola deve começar sozinha pela demonstração?
 * A reunião é a única etapa do negócio que ainda depende de gente, então
 * ela só é oferecida a quem tem cargo para decidir, porte para justificar
 * e prazo para acontecer.
 *
 * As opções abaixo são as mesmas do formulário (/contato). O espelho em
 * TypeScript fica em app/src/lib/qualificacao.ts; o teste
 * qualificacao.test.js confere que os dois não divergiram.
 */

const CARGOS = [
    { valor: 'direcao', rotulo: 'Direção', decide: true },
    { valor: 'mantenedor', rotulo: 'Mantenedor(a) ou proprietário(a)', decide: true },
    { valor: 'coordenacao', rotulo: 'Coordenação pedagógica', decide: true },
    { valor: 'professor', rotulo: 'Professor(a)', decide: false },
    { valor: 'outro', rotulo: 'Outro', decide: false }
];

const FAIXAS_ALUNOS = [
    { valor: 'ate_150', rotulo: 'Até 150', acimaDe150: false },
    { valor: '151_400', rotulo: '151 a 400', acimaDe150: true },
    { valor: '401_800', rotulo: '401 a 800', acimaDe150: true },
    { valor: 'mais_800', rotulo: 'Mais de 800', acimaDe150: true }
];

const ESTRUTURAS = [
    { valor: 'nada', rotulo: 'Não temos nada' },
    { valor: 'kits', rotulo: 'Temos alguns kits' },
    { valor: 'laboratorio', rotulo: 'Temos laboratório montado' }
];

const PRAZOS = [
    { valor: 'ate_3_meses', rotulo: 'Em até 3 meses', comPrevisao: true },
    { valor: '3_a_6_meses', rotulo: 'Em 3 a 6 meses', comPrevisao: true },
    { valor: 'proximo_ano', rotulo: 'No próximo ano letivo', comPrevisao: true },
    { valor: 'sem_previsao', rotulo: 'Ainda sem previsão', comPrevisao: false }
];

const achar = (lista, valor) => lista.find((o) => o.valor === valor) || null;

/**
 * Critério inicial: cargo de decisão ou coordenação E mais de 150 alunos
 * E prazo diferente de "Ainda sem previsão".
 *
 * Devolve também os motivos da recusa, para o painel de suporte mostrar
 * por que um contato não recebeu a agenda. Valor desconhecido em qualquer
 * campo conta como não atendido: na dúvida, não ocupa a agenda de ninguém.
 */
function qualificarLead(dados) {
    const d = dados || {};
    const cargo = achar(CARGOS, d.cargo);
    const alunos = achar(FAIXAS_ALUNOS, d.alunos);
    const prazo = achar(PRAZOS, d.prazo);

    const motivos = [];
    if (!cargo || !cargo.decide) motivos.push('cargo');
    if (!alunos || !alunos.acimaDe150) motivos.push('alunos');
    if (!prazo || !prazo.comPrevisao) motivos.push('prazo');

    return { qualificado: motivos.length === 0, motivos };
}

/** Rótulo legível de uma opção, para e-mail, Telegram e URL da agenda. */
function rotuloDe(lista, valor) {
    const o = achar(lista, valor);
    return o ? o.rotulo : '';
}

module.exports = { CARGOS, FAIXAS_ALUNOS, ESTRUTURAS, PRAZOS, qualificarLead, rotuloDe };
