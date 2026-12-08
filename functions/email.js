/**
 * E-mail transacional pelo Resend, por HTTP.
 *
 * Sem dependência nova: usa o `fetch` nativo do Node 20. A chave vem do
 * segredo RESEND_API_KEY (Secret Manager), que só existe no ambiente das
 * functions declaradas com `runWith({ secrets: ['RESEND_API_KEY'] })`.
 *
 * Regra de ouro deste módulo: E-MAIL NUNCA DERRUBA O QUE O CHAMOU. Quem
 * chama está liberando um plano pago ou encerrando um acesso; se o Resend
 * estiver fora do ar, ou a chave não tiver sido configurada, o pagamento
 * tem de ser aplicado do mesmo jeito. Por isso `enviarEmail` não lança:
 * registra no log e devolve { enviado: false, motivo }.
 */

const RESEND_URL = 'https://api.resend.com/emails';
const REMETENTE = 'Izicode Edu <contato@izicode.com.br>';
const REPLY_TO_PADRAO = 'contato@izicode.com.br';
const SITE = 'https://izicode.com.br';

const emailPlausivel = (e) => typeof e === 'string' && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(e) && e.length <= 254;

/**
 * Envia um e-mail. Devolve { enviado: true, id } ou { enviado: false, motivo }.
 *
 * `opcoes.fetch` e `opcoes.chave` existem para o teste injetar um
 * substituto; em produção ficam de fora.
 */
async function enviarEmail({ para, assunto, texto, html, replyTo }, opcoes = {}) {
    const chave = opcoes.chave !== undefined ? opcoes.chave : process.env.RESEND_API_KEY;
    const buscar = opcoes.fetch || globalThis.fetch;

    if (!emailPlausivel(para)) {
        console.warn('E-mail: destinatário ausente ou inválido. Nada enviado.');
        return { enviado: false, motivo: 'destinatario-invalido' };
    }
    if (!chave) {
        // O assunto entra no log; o endereço e o corpo, não.
        console.warn(`E-mail: RESEND_API_KEY não configurada. Não enviado: "${assunto}".`);
        return { enviado: false, motivo: 'sem-segredo' };
    }

    try {
        const resposta = await buscar(RESEND_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${chave}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: REMETENTE,
                to: [para],
                subject: assunto,
                text: texto,
                html,
                reply_to: replyTo || process.env.EMAIL_REPLY_TO || REPLY_TO_PADRAO
            })
        });

        if (!resposta.ok) {
            const detalhe = await resposta.text().catch(() => '');
            console.error(`E-mail: Resend respondeu ${resposta.status} para "${assunto}". ${detalhe.slice(0, 300)}`);
            return { enviado: false, motivo: `http-${resposta.status}` };
        }
        const corpo = await resposta.json().catch(() => ({}));
        return { enviado: true, id: corpo.id || null };
    } catch (erro) {
        console.error(`E-mail: falha de rede ao enviar "${assunto}":`, erro.message);
        return { enviado: false, motivo: 'rede' };
    }
}

/* ------------------------------------------------------------------ */
/* Montagem: o mesmo conteúdo em texto puro e em HTML                 */
/* ------------------------------------------------------------------ */

const escapar = (t) =>
    String(t == null ? '' : t)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

/**
 * Primeiro nome para a saudação, ou vazio.
 *
 * O nome vem de formulário público. Sem filtro, alguém preencheria o campo
 * com uma frase e um link e usaria o nosso remetente para mandar a
 * mensagem dele a um terceiro. Só letras, um nome, tamanho curto.
 */
function primeiroNome(nome) {
    const primeiro = String(nome == null ? '' : nome).trim().split(/\s+/)[0] || '';
    return /^[\p{L}'-]{2,30}$/u.test(primeiro) ? primeiro : '';
}

function dataBR(ms) {
    if (ms == null) return '';
    return new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function dataHoraBR(ms) {
    if (ms == null) return '';
    return new Date(ms).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }) + ' (horário de Brasília)';
}

function reais(centavos) {
    return (Number(centavos || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Blocos aceitos:
 *   'texto'                         parágrafo
 *   { botao: { rotulo, url } }      chamada para ação (vira link no texto puro)
 *   { lista: ['a', 'b'] }           itens
 *   { dados: [['Rótulo', 'valor']] } pares rótulo/valor
 */
function montar({ assunto, saudacao, blocos }) {
    const linhasTexto = [];
    const partesHtml = [];

    if (saudacao) {
        linhasTexto.push(saudacao, '');
        partesHtml.push(`<p style="margin:0 0 16px">${escapar(saudacao)}</p>`);
    }

    for (const bloco of blocos.filter(Boolean)) {
        if (typeof bloco === 'string') {
            linhasTexto.push(bloco, '');
            partesHtml.push(`<p style="margin:0 0 16px">${escapar(bloco)}</p>`);
        } else if (bloco.botao) {
            linhasTexto.push(`${bloco.botao.rotulo}: ${bloco.botao.url}`, '');
            partesHtml.push(
                `<p style="margin:8px 0 24px"><a href="${escapar(bloco.botao.url)}" ` +
                'style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;' +
                `font-weight:bold;padding:12px 22px;border-radius:10px">${escapar(bloco.botao.rotulo)}</a></p>`
            );
        } else if (bloco.lista) {
            for (const item of bloco.lista) linhasTexto.push(`- ${item}`);
            linhasTexto.push('');
            partesHtml.push(
                `<ul style="margin:0 0 16px;padding-left:20px">${bloco.lista
                    .map((i) => `<li style="margin-bottom:6px">${escapar(i)}</li>`)
                    .join('')}</ul>`
            );
        } else if (bloco.dados) {
            for (const [rotulo, valor] of bloco.dados) linhasTexto.push(`${rotulo}: ${valor}`);
            linhasTexto.push('');
            partesHtml.push(
                `<table style="margin:0 0 16px;border-collapse:collapse">${bloco.dados
                    .map(
                        ([r, v]) =>
                            `<tr><td style="padding:4px 16px 4px 0;color:#64748b">${escapar(r)}</td>` +
                            `<td style="padding:4px 0;font-weight:bold">${escapar(v)}</td></tr>`
                    )
                    .join('')}</table>`
            );
        }
    }

    const rodape = `Izicode Edu — ${SITE}\nDúvidas? Responda este e-mail.`;
    linhasTexto.push('--', rodape);

    const html =
        '<!doctype html><html lang="pt-BR"><body style="margin:0;padding:24px;background:#f8fafc;' +
        'font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#0f172a">' +
        '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;' +
        'border-radius:14px;padding:28px">' +
        `<h1 style="margin:0 0 20px;font-size:20px">${escapar(assunto)}</h1>` +
        partesHtml.join('') +
        '<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:13px;color:#64748b">' +
        `Izicode Edu — <a href="${SITE}" style="color:#64748b">izicode.com.br</a><br>` +
        'Dúvidas? Responda este e-mail.</p>' +
        '</div></body></html>';

    return { assunto, texto: linhasTexto.join('\n'), html };
}

const ola = (nome) => {
    const n = primeiroNome(nome);
    return n ? `Olá, ${n}!` : 'Olá!';
};

/* ------------------------------------------------------------------ */
/* Modelos                                                            */
/* ------------------------------------------------------------------ */

const SEM_COBRANCA_AUTOMATICA =
    'Não existe cobrança automática: nada é debitado sozinho. Para continuar depois dessa data, ' +
    'basta gerar um novo Pix em "Assinatura".';

/** Pagamento confirmado — PRO (tipo 'assinatura') ou escola. */
function pagamentoConfirmado({ nome, tipo, nomePlano, valorCentavos, validadeMs, escolaNome, url }) {
    const escola = tipo === 'escola';
    return montar({
        assunto: escola ? 'Pagamento confirmado: sua escola está ativa' : 'Pagamento confirmado: seu plano PRO está ativo',
        saudacao: ola(nome),
        blocos: [
            escola
                ? `Recebemos o pagamento do Pacote Escola${escolaNome ? ` de ${escolaNome}` : ''}. A gestão de turmas já está liberada, e os professores vinculados à escola passam a ter os benefícios do PRO.`
                : 'Recebemos o seu pagamento. Todas as ferramentas do plano PRO já estão liberadas na sua conta.',
            {
                dados: [
                    ['Plano', nomePlano || (escola ? 'Pacote Escola' : 'Professor PRO')],
                    valorCentavos ? ['Valor pago', reais(valorCentavos)] : null,
                    validadeMs ? ['Acesso até', dataBR(validadeMs)] : null
                ].filter(Boolean)
            },
            SEM_COBRANCA_AUTOMATICA,
            { botao: { rotulo: escola ? 'Abrir o painel da escola' : 'Abrir a plataforma', url } }
        ]
    });
}

/**
 * Aviso de vencimento.
 * `quando`: 'd-5' | 'd-1' | 'migracao' (conta paga antiga que acabou de
 * ganhar uma data de vencimento).
 */
function avisoVencimento({ nome, tipo, quando, validadeMs, urlRenovar, escolaNome }) {
    const escola = tipo === 'escola';
    const oQue = escola ? `o plano da escola${escolaNome ? ` ${escolaNome}` : ''}` : 'o seu plano PRO';
    const data = dataBR(validadeMs);

    if (quando === 'migracao') {
        return montar({
            assunto: escola ? 'Sua escola agora tem data de validade' : 'Seu plano PRO agora tem data de validade',
            saudacao: ola(nome),
            blocos: [
                `Mudamos a forma como os planos funcionam: cada pagamento passa a valer por um período (um mês, ou doze no plano anual). Até agora, ${oQue} não tinha data para terminar.`,
                `Para ninguém ser pego de surpresa, o acesso continua liberado, sem custo, até ${data}.`,
                'Depois dessa data, para continuar basta gerar um novo Pix. Não existe cobrança automática: nada é debitado sozinho.',
                { botao: { rotulo: 'Ver minha assinatura', url: urlRenovar } }
            ]
        });
    }

    const amanha = quando === 'd-1';
    return montar({
        assunto: amanha
            ? `Último aviso: ${escola ? 'o plano da escola' : 'seu plano PRO'} vence em ${data}`
            : `${escola ? 'O plano da escola' : 'Seu plano PRO'} vence em ${data}`,
        saudacao: ola(nome),
        blocos: [
            `O período pago de ${oQue} vai até ${data}.`,
            'Renovando antes dessa data você não perde nenhum dia: o novo período é somado ao que ainda resta.',
            escola
                ? 'Sem renovação, depois de 3 dias de tolerância a escola volta ao modo demonstração: as turmas e os dados continuam guardados, mas a edição fica bloqueada e os professores perdem os benefícios do PRO.'
                : 'Sem renovação, depois de 3 dias de tolerância a conta volta ao plano gratuito. Seus projetos continuam guardados.',
            'A renovação é por um novo Pix. Não existe cobrança automática.',
            { botao: { rotulo: 'Renovar agora', url: urlRenovar } }
        ]
    });
}

/** Acesso encerrado (D+3). */
function acessoEncerrado({ nome, tipo, validadeMs, urlRenovar, escolaNome }) {
    const escola = tipo === 'escola';
    return montar({
        assunto: escola ? 'O plano da escola foi encerrado' : 'Seu plano PRO foi encerrado',
        saudacao: ola(nome),
        blocos: [
            escola
                ? `O período pago da escola${escolaNome ? ` ${escolaNome}` : ''} terminou em ${dataBR(validadeMs)} e não houve renovação. A escola voltou ao modo demonstração.`
                : `O período pago do seu plano PRO terminou em ${dataBR(validadeMs)} e não houve renovação. Sua conta voltou ao plano gratuito.`,
            escola
                ? 'Nada foi apagado: turmas, alunos e histórico continuam guardados. Ao renovar, tudo volta a funcionar na hora.'
                : 'Nada foi apagado: seus projetos e seu progresso continuam guardados. Ao renovar, tudo volta a funcionar na hora.',
            { botao: { rotulo: 'Renovar com Pix', url: urlRenovar } }
        ]
    });
}

/** Escola criada em modo demonstração, com os códigos de acesso. */
function escolaCriada({ nome, escolaNome, codigoProfessor, codigoAluno, urlPainel }) {
    return montar({
        assunto: `Sua escola foi criada: ${escolaNome}`,
        saudacao: ola(nome),
        blocos: [
            `A escola ${escolaNome} está criada em modo demonstração. Você já pode navegar por toda a plataforma.`,
            'Estes são os códigos de acesso. Cada pessoa informa o código no cadastro e já entra vinculada à escola:',
            {
                dados: [
                    ['Código do professor', codigoProfessor],
                    ['Código do aluno', codigoAluno]
                ]
            },
            'Guarde o código do professor com cuidado: quem o tiver entra como docente da escola.',
            'No modo demonstração a criação de turmas fica bloqueada. Ela é liberada automaticamente assim que o Pacote Escola é pago, sem depender de ninguém da equipe.',
            { botao: { rotulo: 'Abrir o painel da escola', url: urlPainel } }
        ]
    });
}

/** Confirmação para quem preencheu o formulário de contato. */
function leadRecebido({ nome, escola, qualificado, urlAgenda, urlDemo }) {
    const blocos = ['Recebemos a sua mensagem.'];
    if (escola && qualificado) {
        blocos.push(
            'Pelo que você contou, o melhor próximo passo é uma reunião de diagnóstico com a nossa equipe. Se ainda não escolheu um horário, é por aqui:',
            { botao: { rotulo: 'Escolher o horário da reunião', url: urlAgenda } }
        );
    } else if (escola) {
        blocos.push(
            'O jeito mais rápido de avaliar a plataforma é usá-la: a escola de demonstração é gratuita, fica pronta na hora e não depende de ninguém da equipe.',
            { botao: { rotulo: 'Criar a escola de demonstração', url: urlDemo } }
        );
    } else {
        blocos.push('Respondemos por este e-mail. Enquanto isso, a conta gratuita já dá acesso à plataforma.', {
            botao: { rotulo: 'Criar conta grátis', url: urlDemo }
        });
    }
    return montar({ assunto: 'Recebemos sua mensagem', saudacao: ola(nome), blocos });
}

/** Aviso INTERNO: reunião agendada, reagendada ou cancelada. */
function reuniaoAgendada({ status, nome, email, inicioMs, dados }) {
    const verbo = { agendada: 'Reunião agendada', reagendada: 'Reunião reagendada', cancelada: 'Reunião cancelada' }[status] || 'Reunião';
    const d = dados || {};
    return montar({
        assunto: `${verbo}: ${d.escola || nome || email}`,
        blocos: [
            status === 'cancelada'
                ? 'Uma reunião de diagnóstico foi cancelada no Cal.com.'
                : 'Uma escola qualificada escolheu horário para a reunião de diagnóstico.',
            {
                dados: [
                    inicioMs ? ['Quando', dataHoraBR(inicioMs)] : null,
                    ['Nome', nome || '—'],
                    ['E-mail', email || '—'],
                    d.telefone ? ['WhatsApp', d.telefone] : null,
                    d.escola ? ['Escola', d.escola] : null,
                    d.cargo ? ['Cargo', d.cargo] : null,
                    d.cidade ? ['Cidade/UF', d.cidade] : null,
                    d.alunos ? ['Alunos', d.alunos] : null,
                    d.estrutura ? ['Estrutura', d.estrutura] : null,
                    d.prazo ? ['Prazo', d.prazo] : null
                ].filter(Boolean)
            },
            { botao: { rotulo: 'Abrir o painel de suporte', url: `${SITE}/app/admin/suporte` } }
        ]
    });
}

module.exports = {
    REMETENTE,
    SITE,
    enviarEmail,
    primeiroNome,
    dataBR,
    dataHoraBR,
    modelos: {
        pagamentoConfirmado,
        avisoVencimento,
        acessoEncerrado,
        escolaCriada,
        leadRecebido,
        reuniaoAgendada
    }
};
