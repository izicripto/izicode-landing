import { ArrowRight, Check, Minus, School, ShieldCheck } from "lucide-react"
import { PLANO_ESCOLA, formatarPreco } from "@/lib/planos"
import { Button } from "@/components/ui/button"
import { SimuladorEscola, type SimulacaoEscola } from "@/components/planos/simulador-escola"
import { useSeo, SEO_PAGINAS } from "@/lib/seo"

/**
 * Página perene para escolas.
 *
 * Substitui /2027, que era uma proposta com prazo (15/12/2026), prometia
 * "pague 10, use 12" — desconto que o checkout nunca cobrou — e incluía
 * formação e acompanhamento feitos pela equipe. Aqui fica só o que não
 * vence e o que a plataforma entrega sozinha: preço por assentos, o que
 * tem dentro e como contratar. O que depende de gente é consultoria e
 * aparece como tal, com link para /contato.
 *
 * Preço e lista de inclusões vêm de lib/planos — nada de número digitado
 * aqui, para esta página não divergir de /planos nem da cobrança.
 */

/** O login é só com Google: a primeira entrada já cria a conta. */
const CRIAR_CONTA_HREF = "/login.html"
const CONSULTORIA_HREF = PLANO_ESCOLA.consultoriaHref

const DESAFIOS = [
  {
    titulo: "A BNCC cobra, a formação não acompanhou",
    texto:
      'Cultura digital e pensamento computacional ficam com um único professor "de tecnologia" e somem quando ele sai.',
  },
  {
    titulo: "Kit comprado não vira aula",
    texto:
      "Laboratório montado e kits parados no armário: faltam roteiro, sequência didática e tempo de planejamento.",
  },
  {
    titulo: "Não há tempo para planejar do zero",
    texto:
      "Montar uma aula de tecnologia alinhada à BNCC e à série consome horas que o professor não tem.",
  },
  {
    titulo: '"O que meu filho fez?"',
    texto: "A família pergunta e a escola não tem onde mostrar o percurso de cada aluno.",
  },
]

const PLATAFORMA = [
  {
    rotulo: "Planejamento",
    titulo: "Estúdio IA de planos de aula",
    texto: "Roteiros de robótica e cultura maker alinhados à BNCC, prontos para imprimir.",
  },
  {
    rotulo: "Formação",
    titulo: "Academia do Professor",
    texto:
      "Sete trilhas no ritmo de cada professor: Scratch, Arduino, Micro:bit, Code.org, Python, Makey Makey e Tinkercad.",
  },
  {
    rotulo: "Conteúdo",
    titulo: "Biblioteca de projetos",
    texto: "37 roteiros de projeto prontos para adaptar às turmas.",
  },
  {
    rotulo: "Alunos",
    titulo: "Área do aluno",
    texto: "Quiz, XP e ranking: o percurso de cada aluno fica registrado.",
  },
  {
    rotulo: "Gestão",
    titulo: "Turmas e acompanhamento",
    texto:
      "Turmas, professores e alunos com códigos de acesso da escola e painel de acompanhamento por turma.",
  },
]

const A_PARTE = [
  "Kits de robótica e material de consumo",
  "Formação docente presencial",
  "Implantação e consultoria de laboratório maker",
  "Oficinas e eventos na escola",
]

const PASSOS = [
  {
    titulo: "Crie a conta e teste",
    texto:
      "Entre com o Google, escolha o perfil de gestão escolar e navegue pela plataforma sem pagar nada.",
  },
  {
    titulo: "Simule e gere a cobrança",
    texto:
      "Informe quantos professores e alunos vão usar. A cobrança sai por Pix, com o mesmo valor do simulador.",
  },
  {
    titulo: "Validação da escola",
    texto:
      "Depois do pagamento, a Izicode confere os dados da escola, cria o acesso institucional e libera a gestão de turmas em até um dia útil.",
  },
  {
    titulo: "Professores e alunos entram",
    texto: "Cada um usa o código de acesso da escola no cadastro e já entra vinculado a ela.",
  },
]

/** Botões do simulador nesta página: testar primeiro, cobrança depois. */
function AcoesSimulador({ professores, alunos, total }: SimulacaoEscola) {
  return (
    <>
      <Button className="mt-5 w-full" asChild>
        <a href={CRIAR_CONTA_HREF}>
          Criar conta e testar
          <ArrowRight className="h-4 w-4" />
        </a>
      </Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Sem cartão e sem compromisso — a escola navega por tudo antes de decidir.
      </p>

      <div className="mt-5 border-t pt-5">
        <Button variant="outline" className="w-full" asChild>
          <a href={`/app/assinatura?plano=escola&professores=${professores}&alunos=${alunos}`}>
            Gerar cobrança de {formatarPreco(total)}
          </a>
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          A cobrança sai por Pix, com esses assentos. Depois do pagamento, a instituição é validada
          e a gestão de turmas é liberada em até um dia útil.
        </p>
      </div>
    </>
  )
}

export function EscolasPage() {
  useSeo(SEO_PAGINAS.escolas)

  return (
    <>
      {/* Abertura */}
      <section className="border-b bg-muted/30 py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <School className="h-3.5 w-3.5" />
            Para escolas
          </span>
          <h1 className="mt-6 text-balance font-display text-4xl font-extrabold tracking-tight lg:text-5xl">
            Robótica e cultura maker no currículo da sua escola
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            A plataforma Izicode Edu para professores e alunos, com preço transparente e
            proporcional ao tamanho da escola: base de {formatarPreco(PLANO_ESCOLA.baseCentavos)} por
            mês, já com {PLANO_ESCOLA.professoresInclusos} professores e{" "}
            {PLANO_ESCOLA.alunosInclusos} alunos.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <a href={CRIAR_CONTA_HREF}>
                Criar conta e testar
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={CONSULTORIA_HREF}>Agendar conversa sobre consultoria</a>
            </Button>
          </div>
        </div>
      </section>

      {/* O desafio */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              O que trava a tecnologia na escola
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {DESAFIOS.map((d) => (
              <div key={d.titulo} className="rounded-3xl border bg-card p-7 shadow-sm">
                <h3 className="font-display text-lg font-bold">{d.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A plataforma */}
      <section className="border-y bg-muted/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">O que tem na plataforma</h2>
            <p className="mt-3 text-muted-foreground">
              Professores e alunos usam por conta própria, cada um no seu ritmo, sem depender de
              agenda de ninguém.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PLATAFORMA.map((item) => (
              <div key={item.titulo} className="rounded-3xl border bg-card p-7 shadow-sm">
                <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                  {item.rotulo}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold">{item.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Simule o valor para a sua escola
            </h2>
            <p className="mt-3 text-muted-foreground">
              É a mesma conta da cobrança: a base inclui {PLANO_ESCOLA.professoresInclusos}{" "}
              professores e {PLANO_ESCOLA.alunosInclusos} alunos, e cada pessoa a mais soma um valor
              fixo. Quanto maior a escola, menor o custo por aluno.
            </p>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border bg-card p-7 shadow-sm">
              <h3 className="font-display text-xl font-bold">O que está no preço</h3>
              <ul className="mt-5 space-y-2.5">
                {PLANO_ESCOLA.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    {f}
                  </li>
                ))}
              </ul>

              <h3 className="mt-8 font-display text-xl font-bold">Orçamento à parte</h3>
              <ul className="mt-5 space-y-2.5">
                {A_PARTE.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <Minus className="mt-0.5 h-4 w-4 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">Consultoria, quando a escola quiser</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {PLANO_ESCOLA.consultoria}{" "}
                    <a
                      href={CONSULTORIA_HREF}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Agendar conversa
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <SimuladorEscola>{(sim) => <AcoesSimulador {...sim} />}</SimuladorEscola>
          </div>
        </div>
      </section>

      {/* Como começar */}
      <section className="border-y bg-muted/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Da conta criada à primeira aula
            </h2>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="rounded-3xl border bg-card p-7 shadow-sm">
                <p className="font-display text-3xl font-extrabold tabular-nums text-primary">
                  {i + 1}
                </p>
                <h3 className="mt-2 font-display text-lg font-bold">{p.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Fechamento */}
      <section className="py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight">
            Comece pela conta gratuita
          </h2>
          <p className="mt-3 text-muted-foreground">
            A escola testa a plataforma antes de pagar qualquer coisa. Se quiser a nossa equipe
            dentro da escola — formação docente, implantação do laboratório, eventos — isso é
            consultoria, combinada à parte.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <a href={CRIAR_CONTA_HREF}>Criar conta e testar</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href={CONSULTORIA_HREF}>Agendar conversa sobre consultoria</a>
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
