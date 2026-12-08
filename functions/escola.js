/**
 * Escola self-service — a parte que não depende de Firestore.
 *
 * Códigos de acesso e ocupação de assentos são decididos aqui para poderem
 * ser testados com `node --test`. Quem grava é o index.js.
 */

const crypto = require('crypto');

/** Sem O/0, I/1 e L: código vai para cartaz e é digitado por criança. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const PREFIXOS = { teacher: 'PRF', student: 'ALU' };

/**
 * Gera um código de acesso da escola.
 *
 * Formato: prefixo do tipo + 5 caracteres, tudo maiúsculo e sem símbolos —
 * é o que o onboarding espera: ele põe em maiúsculas o que a pessoa digita
 * e procura um documento com esse id em `codigosEscola`. O prefixo deixa
 * visível, para quem distribui, qual código é de professor e qual é de
 * aluno; quem decide o tipo de verdade é o campo `tipo` do índice.
 *
 * `sortear(n)` devolve um inteiro em [0, n). O padrão é o gerador
 * criptográfico; o teste injeta um determinístico.
 */
function gerarCodigo(tipo, sortear = (n) => crypto.randomInt(n)) {
    const prefixo = PREFIXOS[tipo];
    if (!prefixo) throw new Error(`Tipo de código desconhecido: ${tipo}`);
    let corpo = '';
    for (let i = 0; i < 5; i++) corpo += ALFABETO[sortear(ALFABETO.length)];
    return prefixo + corpo;
}

/** O texto tem a forma de um código gerado aqui? */
function codigoValido(codigo) {
    return typeof codigo === 'string' && /^(PRF|ALU)[A-HJKMNP-Z2-9]{5}$/.test(codigo);
}

/**
 * Nome da escola como vai ser gravado: sem espaços sobrando, sem quebra de
 * linha e com tamanho limitado. Vazio vira null, e quem chama recusa.
 */
function normalizarNomeEscola(nome) {
    const limpo = String(nome == null ? '' : nome).replace(/\s+/g, ' ').trim().slice(0, 120);
    return limpo.length >= 2 ? limpo : null;
}

/**
 * Este professor ocupa um assento PRO da escola?
 *
 * O Pacote Escola libera o PRO para a equipe docente até o número de
 * professores contratado. A lista `ocupantes` fica no documento da escola
 * e só o servidor a escreve — senão bastaria o professor se colocar nela.
 *
 *  - quem gere a escola sempre tem assento (e conta no limite);
 *  - quem já está na lista continua;
 *  - quem não está entra se houver vaga;
 *  - sem vaga, não entra: a escola precisa contratar mais assentos.
 *
 * Devolve { temAssento, ocupantes } — `ocupantes` já com o uid incluído
 * quando ele entrou, para quem chama gravar de volta.
 */
function decidirAssento({ ocupantes, uid, limite, ehGestor }) {
    const lista = Array.isArray(ocupantes) ? ocupantes.filter((u) => typeof u === 'string') : [];
    if (lista.includes(uid)) return { temAssento: true, ocupantes: lista, mudou: false };

    const teto = Math.max(1, Math.floor(Number(limite) || 0));
    if (ehGestor || lista.length < teto) {
        return { temAssento: true, ocupantes: [...lista, uid], mudou: true };
    }
    return { temAssento: false, ocupantes: lista, mudou: false };
}

module.exports = { ALFABETO, gerarCodigo, codigoValido, normalizarNomeEscola, decidirAssento };
