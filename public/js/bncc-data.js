/**
 * Referência de códigos BNCC usados no catálogo de projetos do Izicode Edu.
 *
 * Todas as entradas são habilidades reais, com o texto oficial:
 *
 * - Áreas da BNCC geral (Ciências, Arte, Matemática, Língua Portuguesa e
 *   Ensino Médio): Base Nacional Comum Curricular (MEC, 2018). Texto conferido
 *   em 07/12/2026 contra o PDF oficial publicado em
 *   basenacionalcomum.mec.gov.br (BNCC_EI_EF_110518_versaofinal_site.pdf).
 *
 * - Computação (códigos com a sigla "CO", ex.: EF08CO04, EM13CO16): BNCC
 *   Computação, complemento à BNCC (Parecer CNE/CEB nº 2/2022, homologado em
 *   2022, e Resolução CNE/CEB nº 1/2022). Em 07/12/2026 o PDF do anexo no
 *   portal do MEC estava inacessível a acesso automatizado; o texto foi
 *   conferido contra transcrições da tabela oficial em currículos de redes
 *   públicas (Ensino Fundamental: Referencial Curricular de Canoas/RS e
 *   documento de Computação de Novo Progresso/PA; Ensino Médio: Currículo de
 *   Computação do Estado do Piauí, com segunda conferência em Tudo Sala de
 *   Aula). Vale reconferir no anexo do MEC quando houver acesso.
 *
 * Até dezembro de 2026 o catálogo usava códigos com a sigla "TEC" (ex.:
 * EF08TEC04), uma convenção interna que o MEC nunca emitiu. Eles foram
 * substituídos por habilidades reais e não devem voltar a ser usados.
 */

export const BNCC_SKILLS = {
    // Ciências
    'EF05CI01': { official: true, area: 'Ciências · 5º ano', text: 'Explorar fenômenos da vida cotidiana que evidenciem propriedades físicas dos materiais – como densidade, condutibilidade térmica e elétrica, respostas a forças magnéticas, solubilidade, respostas a forças mecânicas (dureza, elasticidade etc.), entre outras.' },
    'EF05CI05': { official: true, area: 'Ciências · 5º ano', text: 'Construir propostas coletivas para um consumo mais consciente e criar soluções tecnológicas para o descarte adequado e a reutilização ou reciclagem de materiais consumidos na escola e/ou na vida cotidiana.' },
    'EF07CI02': { official: true, area: 'Ciências · 7º ano', text: 'Diferenciar temperatura, calor e sensação térmica nas diferentes situações de equilíbrio termodinâmico cotidianas.' },
    'EF09CI13': { official: true, area: 'Ciências · 9º ano', text: 'Propor iniciativas individuais e coletivas para a solução de problemas ambientais da cidade ou da comunidade, com base na análise de ações de consumo consciente e de sustentabilidade bem-sucedidas.' },

    // Arte
    'EF15AR04': { official: true, area: 'Arte · 1º ao 5º ano', text: 'Experimentar diferentes formas de expressão artística (desenho, pintura, colagem, quadrinhos, dobradura, escultura, modelagem, instalação, vídeo, fotografia etc.), fazendo uso sustentável de materiais, instrumentos, recursos e técnicas convencionais e não convencionais.' },
    'EF15AR15': { official: true, area: 'Arte · 1º ao 5º ano', text: 'Explorar fontes sonoras diversas, como as existentes no próprio corpo (palmas, voz, percussão corporal), na natureza e em objetos cotidianos, reconhecendo os elementos constitutivos da música e as características de instrumentos musicais variados.' },
    'EF15AR26': { official: true, area: 'Arte · 1º ao 5º ano', text: 'Explorar diferentes tecnologias e recursos digitais (multimeios, animações, jogos eletrônicos, gravações em áudio e vídeo, fotografia, softwares etc.) nos processos de criação artística.' },
    'EF69AR20': { official: true, area: 'Arte · 6º ao 9º ano', text: 'Explorar e analisar elementos constitutivos da música (altura, intensidade, timbre, melodia, ritmo etc.), por meio de recursos tecnológicos (games e plataformas digitais), jogos, canções e práticas diversas de composição/criação, execução e apreciação musicais.' },

    // Matemática (Fundamental)
    'EF04MA16': { official: true, area: 'Matemática · 4º ano', text: 'Descrever deslocamentos e localização de pessoas e de objetos no espaço, por meio de malhas quadriculadas e representações como desenhos, mapas, planta baixa e croquis, empregando termos como direita e esquerda, mudanças de direção e sentido, intersecção, transversais, paralelas e perpendiculares.' },
    'EF04MA26': { official: true, area: 'Matemática · 4º ano', text: 'Identificar, entre eventos aleatórios cotidianos, aqueles que têm maior chance de ocorrência, reconhecendo características de resultados mais prováveis, sem utilizar frações.' },
    'EF05MA22': { official: true, area: 'Matemática · 5º ano', text: 'Apresentar todos os possíveis resultados de um experimento aleatório, estimando se esses resultados são igualmente prováveis ou não.' },
    'EF06MA03': { official: true, area: 'Matemática · 6º ano', text: 'Resolver e elaborar problemas que envolvam cálculos (mentais ou escritos, exatos ou aproximados) com números naturais, por meio de estratégias variadas, com compreensão dos processos neles envolvidos, com e sem uso de calculadora.' },
    'EF06MA24': { official: true, area: 'Matemática · 6º ano', text: 'Resolver e elaborar problemas que envolvam as grandezas comprimento, massa, tempo, temperatura, área (triângulos e retângulos), capacidade e volume (sólidos formados por blocos retangulares), sem uso de fórmulas, inseridos, sempre que possível, em contextos oriundos de situações reais e/ou relacionadas às outras áreas do conhecimento.' },
    'EF06MA27': { official: true, area: 'Matemática · 6º ano', text: 'Determinar medidas da abertura de ângulos, por meio de transferidor e/ou tecnologias digitais.' },
    'EF09MA07': { official: true, area: 'Matemática · 9º ano', text: 'Resolver problemas que envolvam a razão entre duas grandezas de espécies diferentes, como velocidade e densidade demográfica.' },

    // Língua Portuguesa
    'EF15LP05': { official: true, area: 'Língua Portuguesa · 1º ao 5º ano', text: 'Planejar, com a ajuda do professor, o texto que será produzido, considerando a situação comunicativa, os interlocutores (quem escreve/para quem escreve); a finalidade ou o propósito (escrever para quê); a circulação (onde o texto vai circular); o suporte (qual é o portador do texto); a linguagem, organização e forma do texto e seu tema, pesquisando em meios impressos ou digitais, sempre que for preciso, informações necessárias à produção do texto, organizando em tópicos os dados e as fontes pesquisadas.' },

    // Matemática e suas Tecnologias (Ensino Médio)
    'EM13MAT307': { official: true, area: 'Matemática e suas Tecnologias · Ensino Médio', text: 'Empregar diferentes métodos para a obtenção da medida da área de uma superfície (reconfigurações, aproximação por cortes etc.) e deduzir expressões de cálculo para aplicá-las em situações reais (como o remanejamento e a distribuição de plantações, entre outros), com ou sem apoio de tecnologias digitais.' },
    'EM13MAT315': { official: true, area: 'Matemática e suas Tecnologias · Ensino Médio', text: 'Investigar e registrar, por meio de um fluxograma, quando possível, um algoritmo que resolve um problema.' },

    // Ciências da Natureza e suas Tecnologias (Ensino Médio)
    'EM13CNT301': { official: true, area: 'Ciências da Natureza e suas Tecnologias · Ensino Médio', text: 'Construir questões, elaborar hipóteses, previsões e estimativas, empregar instrumentos de medição e representar e interpretar modelos explicativos, dados e/ou resultados experimentais para construir, avaliar e justificar conclusões no enfrentamento de situações-problema sob uma perspectiva científica.' },

    // Linguagens e suas Tecnologias (Ensino Médio)
    'EM13LGG701': { official: true, area: 'Linguagens e suas Tecnologias · Ensino Médio', text: 'Explorar tecnologias digitais da informação e comunicação (TDIC), compreendendo seus princípios e funcionalidades, e utilizá-las de modo ético, criativo, responsável e adequado a práticas de linguagem em diferentes contextos.' },

    // Computação — complemento à BNCC (Parecer CNE/CEB nº 2/2022) · Ensino Fundamental
    'EF06CO02': { official: true, area: 'Computação · 6º ano', text: 'Elaborar algoritmos que envolvam instruções sequenciais, de repetição e de seleção usando uma linguagem de programação.' },
    'EF07CO01': { official: true, area: 'Computação · 7º ano', text: 'Criar soluções de problemas para os quais seja adequado o uso de registros e matrizes unidimensionais para descrever suas informações e automatizá-las usando uma linguagem de programação.' },
    'EF07CO03': { official: true, area: 'Computação · 7º ano', text: 'Construir soluções computacionais de problemas de diferentes áreas do conhecimento, de forma individual e colaborativa, selecionando as estruturas de dados e técnicas adequadas, aperfeiçoando e articulando saberes escolares.' },
    'EF07CO05': { official: true, area: 'Computação · 7º ano', text: 'Criar algoritmos fazendo uso da decomposição e do reúso no processo de solução de forma colaborativa e cooperativa e automatizá-los usando uma linguagem de programação.' },
    'EF07CO06': { official: true, area: 'Computação · 7º ano', text: 'Compreender o papel de protocolos para a transmissão de dados.' },
    'EF08CO02': { official: true, area: 'Computação · 8º ano', text: 'Criar soluções de problemas para os quais seja adequado o uso de listas para descrever suas informações e automatizá-las usando uma linguagem de programação, empregando ou não a recursão como uma técnica de resolver o problema.' },
    'EF08CO04': { official: true, area: 'Computação · 8º ano', text: 'Construir soluções computacionais de problemas de diferentes áreas do conhecimento, de forma individual e colaborativa, selecionando as estruturas de dados e técnicas adequadas, aperfeiçoando e articulando saberes escolares.' },
    'EF09CO02': { official: true, area: 'Computação · 9º ano', text: 'Construir soluções computacionais de problemas de diferentes áreas do conhecimento, de forma individual e colaborativa, selecionando as estruturas de dados e técnicas adequadas, aperfeiçoando e articulando saberes escolares.' },
    'EF09CO03': { official: true, area: 'Computação · 9º ano', text: 'Usar autômatos para descrever comportamentos de forma abstrata automatizando-os através de uma linguagem de programação baseada em eventos.' },

    // Computação — complemento à BNCC (Parecer CNE/CEB nº 2/2022) · Ensino Médio
    'EM13CO01': { official: true, area: 'Computação · Ensino Médio', text: 'Explorar e construir a solução de problemas por meio da reutilização de partes de soluções existentes.' },
    'EM13CO07': { official: true, area: 'Computação · Ensino Médio', text: 'Compreender as diferentes tecnologias, bem como equipamentos, protocolos e serviços envolvidos no funcionamento de redes de computadores, identificando suas possibilidades de escala e confiabilidade.' },
    'EM13CO10': { official: true, area: 'Computação · Ensino Médio', text: 'Conhecer os fundamentos da Inteligência Artificial, comparando-a com a inteligência humana, analisando suas potencialidades, riscos e limites.' },
    'EM13CO12': { official: true, area: 'Computação · Ensino Médio', text: 'Produzir, analisar, gerir e compartilhar informações a partir de dados, utilizando princípios de ciência de dados.' },
    'EM13CO16': { official: true, area: 'Computação · Ensino Médio', text: 'Desenvolver projetos com robótica, utilizando artefatos físicos ou simuladores.' },
    'EM13CO26': { official: true, area: 'Computação · Ensino Médio', text: 'Aplicar os conceitos e pressupostos do direito digital em sua conduta e experiências com o cotidiano da cultura digital, bem como na produção e uso de artefatos computacionais.' }
};

export function getBnccSkill(code) {
    return BNCC_SKILLS[code] || null;
}
