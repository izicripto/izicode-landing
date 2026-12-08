/**
 * Identificador que veio do cliente e vai virar caminho no Firestore.
 *
 * `collection('x').doc(id)` e `doc(\`a/b/${id}\`)` montam um caminho com o
 * texto cru. Se o texto tiver barra, ou for "." ou "..", o SDK levanta uma
 * exceção antes de qualquer conferência nossa — a função morre com 500 e o
 * cliente recebe "erro interno" no lugar de "não encontrado".
 *
 * Isso não era brecha de dado: nada escapava do lugar certo. Era pior de
 * outro jeito — qualquer pessoa, sem estar logada, conseguia encher o
 * monitoramento de erro 500 à vontade, e aí a falha de verdade some no meio
 * do ruído. Um caso passava direto: "a/b/c" completa um caminho de
 * documento válido e apontava a leitura para uma subcoleção que ninguém
 * pretendia expor.
 *
 * As regras são as do próprio Firestore para id de documento.
 */
function idDeDocumentoValido(id) {
    return (
        typeof id === 'string' &&
        id.length > 0 &&
        Buffer.byteLength(id, 'utf8') <= 1500 &&
        !id.includes('/') &&
        id !== '.' &&
        id !== '..' &&
        !/^__.*__$/.test(id)
    );
}

module.exports = { idDeDocumentoValido };
