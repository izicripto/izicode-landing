import { useCallback, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  CheckCircle2,
  Loader2,
  Clock,
  ArrowRight,
  Sparkles,
  School,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  QrCode,
  TicketPercent,
  X,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { isProUser } from "@/lib/roles"
import {
  PLANOS_PROFESSOR,
  PLANO_ESCOLA,
  NOMES_PLANO,
  calcularEscola,
  formatarPreco,
} from "@/lib/planos"
import type { CheckoutResposta, PreviaCupom } from "@/lib/checkout"
import {
  criarCheckout,
  confirmarPagamento,
  guardarPagamentoPendente,
  lerPagamentoPendente,
  limparPagamentoPendente,
  descreverFalhaCheckout,
  validarCupom,
  motivoCupom,
  type StatusPagamento,
} from "@/lib/checkout"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"

/** Planos que a própria pessoa contrata sozinha, sem passar pelo comercial. */
const AUTOATENDIMENTO = PLANOS_PROFESSOR.filter((p) => p.precoCentavos > 0)

/**
 * Quantas vezes tentar confirmar sozinho antes de pedir para a pessoa
 * atualizar. O webhook costuma chegar em segundos; passar disso é sinal de
 * que algo travou e insistir só gasta chamada.
 */
const TENTATIVAS = 6
const INTERVALO_MS = 5000

export function AssinaturaPage() {
  const { user, userData, role } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const pro = isProUser(userData, user?.email)

  const [criando, setCriando] = useState<string | null>(null)
  const [conferindo, setConferindo] = useState(false)
  const [status, setStatus] = useState<StatusPagamento | null>(null)
  const [tentativa, setTentativa] = useState(0)
  // Checkout fora do ar: um toast some em 7 segundos e leva a venda junto.
  // Este aviso fica na tela com um caminho alternativo até a pessoa sair.
  const [indisponivel, setIndisponivel] = useState(false)
  // O Pix aberto agora. A v2 devolve codigo e QR em vez de uma pagina
  // hospedada, entao o pagamento acontece aqui mesmo, sem tirar a pessoa
  // do painel.
  const [pix, setPix] = useState<CheckoutResposta | null>(null)
  const [copiado, setCopiado] = useState(false)

  // Cupom: um campo só para a página. Ao aplicar, ele é conferido contra cada
  // plano visível, e cada card mostra o próprio preço com desconto (ou nada,
  // se o cupom não vale para ele). O servidor confere de novo ao gerar o Pix.
  const [cupomTexto, setCupomTexto] = useState(params.get("cupom") ?? "")
  const [cupomAplicado, setCupomAplicado] = useState<string | null>(null)
  const [previas, setPrevias] = useState<Record<string, PreviaCupom>>({})
  const [cupomErro, setCupomErro] = useState<string | null>(null)
  const [validandoCupom, setValidandoCupom] = useState(false)

  // O id vem da URL de retorno da AbacatePay; o localStorage é a reserva
  // para quando a pessoa volta pelo botão do navegador, sem a query.
  const pagamentoId = params.get("pagamento") ?? lerPagamentoPendente()

  const conferir = useCallback(
    async (id: string, silencioso = false) => {
      setConferindo(true)
      try {
        const resultado = await confirmarPagamento(id)
        setStatus(resultado)
        if (resultado.status === "paid") {
          limparPagamentoPendente()
          if (resultado.tipo === "escola") {
            toast.sucesso(
              "Pagamento confirmado",
              "Nossa equipe entra em contato para validar a escola e liberar a chave de acesso."
            )
          } else {
            toast.sucesso("Plano PRO liberado!", "Todas as ferramentas já estão abertas na sua conta.")
          }
        }
        return resultado
      } catch (err) {
        if (!silencioso) {
          const { titulo, detalhe } = descreverFalhaCheckout(err, "conferir")
          toast.erro(titulo, detalhe)
        }
        return null
      } finally {
        setConferindo(false)
      }
    },
    [toast]
  )

  // Ao voltar do checkout, a tela confere sozinha. O webhook é o caminho
  // principal, mas ele atrasa — e quem acabou de pagar está olhando para
  // esta tela esperando o acesso, não querendo apertar um botão.
  useEffect(() => {
    if (!pagamentoId || status?.status === "paid" || tentativa >= TENTATIVAS) return

    const espera = tentativa === 0 ? 0 : INTERVALO_MS
    const t = setTimeout(async () => {
      const r = await conferir(pagamentoId, true)
      if (r?.status !== "paid") setTentativa((n) => n + 1)
    }, espera)

    return () => clearTimeout(t)
  }, [pagamentoId, tentativa, status, conferir])

  async function assinar(planId: string, assentos?: { professores: number; alunos: number }) {
    setCriando(planId)
    try {
      const r = await criarCheckout({
        plan: planId,
        ...assentos,
        ...(previas[planId] && cupomAplicado ? { cupom: cupomAplicado } : {}),
      })
      guardarPagamentoPendente(r.paymentId)
      setPix(r)
      // O id entra na URL para a pessoa poder recarregar a página, ou
      // voltar depois, sem perder o pagamento em aberto.
      setParams({ pagamento: r.paymentId }, { replace: true })
      setCriando(null)
    } catch (err) {
      const { titulo, detalhe } = descreverFalhaCheckout(err)
      toast.erro(titulo, detalhe)
      if (titulo.includes("indisponíveis")) setIndisponivel(true)
      setCriando(null)
    }
  }

  async function aplicarCupom(alvos: { plan: string; professores?: number; alunos?: number }[]) {
    const codigo = cupomTexto.trim()
    if (!codigo) return
    setValidandoCupom(true)
    setCupomErro(null)
    const resultados = await Promise.allSettled(alvos.map((a) => validarCupom({ ...a, cupom: codigo })))
    const novas: Record<string, PreviaCupom> = {}
    let motivo: string | null = null
    resultados.forEach((r, i) => {
      if (r.status === "fulfilled") novas[alvos[i].plan] = r.value
      else motivo ??= motivoCupom(r.reason) ?? "Não foi possível conferir o cupom agora."
    })
    setPrevias(novas)
    const validas = Object.values(novas)
    if (validas.length > 0) {
      setCupomAplicado(validas[0].codigo)
    } else {
      setCupomAplicado(null)
      setCupomErro(motivo)
    }
    setValidandoCupom(false)
  }

  function removerCupom() {
    setCupomAplicado(null)
    setPrevias({})
    setCupomErro(null)
    setCupomTexto("")
  }

  /** Preço do card: riscado + com desconto quando o cupom vale para o plano. */
  function preco(planId: string, centavos: number) {
    const classe = "font-display text-3xl font-extrabold tabular-nums"
    const previa = previas[planId]
    if (!previa) return <span className={classe}>{formatarPreco(centavos)}</span>
    return (
      <>
        <span className="text-base text-muted-foreground line-through tabular-nums">
          {formatarPreco(previa.precoOriginalCentavos)}
        </span>{" "}
        <span className={classe + " text-emerald-700"}>{formatarPreco(previa.precoFinalCentavos)}</span>
      </>
    )
  }

  function campoCupom(alvos: { plan: string; professores?: number; alunos?: number }[]) {
    return (
      <div className="mb-6 max-w-xl rounded-2xl border bg-card p-4 shadow-sm">
        {cupomAplicado ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <TicketPercent className="h-5 w-5 text-emerald-600" />
            <p className="min-w-0 flex-1">
              Cupom <strong className="font-mono">{cupomAplicado}</strong> aplicado
              {alvos.length > 1 && Object.keys(previas).length < alvos.length
                ? " — vale só para os planos com preço em verde."
                : "."}
            </p>
            <Button variant="ghost" size="sm" onClick={removerCupom}>
              <X className="h-4 w-4" />
              Remover
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              aplicarCupom(alvos)
            }}
          >
            <TicketPercent className="h-5 w-5 text-muted-foreground" />
            <label htmlFor="cupom" className="text-sm font-semibold">
              Tem um cupom?
            </label>
            <input
              id="cupom"
              value={cupomTexto}
              onChange={(e) => setCupomTexto(e.target.value.toUpperCase())}
              placeholder="CÓDIGO"
              maxLength={30}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2 font-mono text-sm uppercase outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <Button type="submit" variant="outline" size="sm" disabled={validandoCupom || !cupomTexto.trim()}>
              {validandoCupom ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Aplicar
            </Button>
            {cupomErro && <p className="basis-full text-sm text-destructive">{cupomErro}</p>}
          </form>
        )}
      </div>
    )
  }

  /** Caminho de saída quando o pagamento automático não está disponível. */
  const avisoIndisponivel = indisponivel && (
    <div className="mb-6 flex flex-wrap items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">O pagamento automático está fora do ar</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Nada foi cobrado de você. Nossa equipe consegue gerar a cobrança manualmente e liberar seu
          acesso hoje mesmo — é só nos dizer qual plano você quer.
        </p>
        <Button className="mt-4" variant="outline" asChild>
          <Link to={`/contato?plano=${params.get("plano") ?? "pro_mensal"}`}>
            Falar com a equipe
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  )

  /* ---------------- Já é PRO ---------------- */
  if (pro && status?.status !== "paid") {
    return (
      <>
        <PageHeader title="Sua assinatura" subtitle="Plano e acesso da sua conta." />
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
            <div>
              <h2 className="font-display text-xl font-bold">Plano PRO ativo</h2>
              <p className="mt-1 text-muted-foreground">
                {role === "admin" || role === "dev"
                  ? "Sua conta é de administração e tem acesso total à plataforma."
                  : "Todas as ferramentas estão liberadas: IA sem limite, trilhas completas e exportação dos roteiros."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild>
                  <Link to="/app/estudio">
                    Ir para o Estúdio IA
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/app/academia">Ver a Academia</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  /* ---------------- Pix aberto, esperando pagamento ---------------- */
  if (pix && status?.status !== "paid") {
    return (
      <>
        <PageHeader
          title="Pague com Pix"
          subtitle="Assim que o pagamento cair, seu acesso é liberado automaticamente — sem precisar avisar ninguém."
        />

        <div className="grid max-w-3xl gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-3">
            {pix.brCodeBase64 ? (
              <img
                src={pix.brCodeBase64}
                alt="QR Code do Pix para pagamento"
                className="h-56 w-56 rounded-2xl border bg-white p-3"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center rounded-2xl border bg-muted/40">
                <QrCode className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Abra o app do banco e<br />
              aponte para o código
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              Valor
            </p>
            <p className="font-display text-3xl font-extrabold tabular-nums">
              {formatarPreco(pix.amountCents)}
            </p>
            {pix.coupon && pix.originalAmountCents && pix.originalAmountCents > pix.amountCents && (
              <p className="mt-1 text-sm text-emerald-700">
                Cupom {pix.coupon}: de {formatarPreco(pix.originalAmountCents)} por{" "}
                {formatarPreco(pix.amountCents)}
              </p>
            )}

            <p className="mt-5 text-sm font-semibold">Ou copie o código Pix</p>
            <div className="mt-2 flex gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border bg-muted/50 px-3 py-2.5 font-mono text-xs">
                {pix.brCode}
              </code>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(pix.brCode)
                    setCopiado(true)
                    setTimeout(() => setCopiado(false), 2500)
                  } catch {
                    // Alguns navegadores bloqueiam a área de transferência.
                    // O código está visível ao lado para copiar à mão.
                    toast.aviso("Copie manualmente", "Seu navegador bloqueou a cópia automática.")
                  }
                }}
              >
                {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiado ? "Copiado" : "Copiar"}
              </Button>
            </div>

            <div className="mt-6 flex items-center gap-2.5 rounded-xl border bg-muted/40 p-4 text-sm">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
              <p className="text-muted-foreground">
                Estamos conferindo o pagamento sozinhos. Pode deixar esta aba aberta.
              </p>
            </div>

            <Button
              variant="ghost"
              className="mt-3"
              onClick={() => pagamentoId && conferir(pagamentoId)}
              disabled={conferindo}
            >
              <RefreshCw className="h-4 w-4" />
              Já paguei, conferir agora
            </Button>
          </div>
        </div>
      </>
    )
  }

  /* ---------------- Voltando de um pagamento ---------------- */
  if (pagamentoId && status?.status !== "paid") {
    const desistiu = tentativa >= TENTATIVAS
    return (
      <>
        <PageHeader title="Confirmando seu pagamento" subtitle="Isso costuma levar poucos segundos." />
        <div className="rounded-3xl border bg-card p-8">
          <div className="flex items-start gap-4">
            {desistiu ? (
              <Clock className="mt-0.5 h-7 w-7 shrink-0 text-amber-600" />
            ) : (
              <Loader2 className="mt-0.5 h-7 w-7 shrink-0 animate-spin text-primary" />
            )}
            <div>
              <h2 className="font-display text-xl font-bold">
                {desistiu ? "Ainda não recebemos a confirmação" : "Conferindo com o banco..."}
              </h2>
              <p className="mt-1 text-muted-foreground">
                {desistiu
                  ? "Pagamentos por Pix costumam cair na hora, mas às vezes demoram alguns minutos. " +
                    "Seu acesso é liberado automaticamente assim que a confirmação chegar — você não " +
                    "precisa pagar de novo."
                  : "Assim que o pagamento for confirmado, o acesso é liberado automaticamente."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => pagamentoId && conferir(pagamentoId)} disabled={conferindo}>
                  {conferindo ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Conferindo...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Conferir agora
                    </>
                  )}
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/contato?plano=suporte">Falar com a equipe</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  /* ---------------- Pagamento confirmado ---------------- */
  if (status?.status === "paid") {
    const escola = status.tipo === "escola"
    return (
      <>
        <PageHeader title="Pagamento confirmado" subtitle="Obrigado!" />
        <div
          className={`rounded-3xl border p-8 ${
            escola ? "border-sky-200 bg-sky-50" : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <div className="flex items-start gap-4">
            {escola ? (
              <School className="mt-0.5 h-7 w-7 shrink-0 text-sky-600" />
            ) : (
              <Sparkles className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
            )}
            <div>
              <h2 className="font-display text-xl font-bold">
                {escola ? "Recebemos o pagamento da escola" : "Seu plano PRO está ativo"}
              </h2>
              <p className="mt-1 text-muted-foreground">
                {escola
                  ? "Agora nossa equipe confere os dados da instituição e libera a chave de acesso da " +
                    "escola. Entramos em contato pelo e-mail do pagamento em até um dia útil — a gestão " +
                    "de turmas é liberada nessa validação."
                  : "Todas as ferramentas já estão abertas na sua conta: IA sem limite, trilhas completas " +
                    "e exportação dos roteiros."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {escola ? (
                  <Button asChild>
                    <Link to="/app/escola">
                      Ver o painel da escola
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild>
                    <Link to="/app/estudio">
                      Começar pelo Estúdio IA
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  /* ---------------- Cobrança da escola ---------------- */
  // Vem do simulador da página de planos, com os assentos escolhidos lá.
  // O valor mostrado aqui é recalculado com a mesma fórmula, e o servidor
  // recalcula de novo antes de cobrar — o navegador nunca define o preço.
  if (params.get("plano") === "escola") {
    const professores = Number(params.get("professores")) || PLANO_ESCOLA.professoresInclusos
    const alunos = Number(params.get("alunos")) || PLANO_ESCOLA.alunosInclusos
    const total = calcularEscola(professores, alunos)

    return (
      <>
        <PageHeader
          title="Contratação da escola"
          subtitle="Confira os assentos antes de gerar a cobrança."
        />

        {avisoIndisponivel}
        {campoCupom([{ plan: "escola", professores, alunos }])}

        <div className="max-w-2xl rounded-3xl border bg-card p-7 shadow-sm">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                Professores
              </dt>
              <dd className="font-display text-2xl font-bold tabular-nums">{professores}</dd>
            </div>
            <div>
              <dt className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                Alunos
              </dt>
              <dd className="font-display text-2xl font-bold tabular-nums">{alunos}</dd>
            </div>
          </dl>

          <div className="mt-6 rounded-2xl bg-muted/60 p-5">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              Mensalidade
            </p>
            <p>
              {preco("escola", total)}
              <span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span>
            </p>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm">
            <School className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <p className="text-muted-foreground">
              <strong className="text-foreground">Como funciona depois do pagamento:</strong> a gestão
              de turmas <em>não</em> é liberada automaticamente. Nossa equipe confere os dados da
              instituição, valida a chave de acesso da escola e entra em contato em até um dia útil.{" "}
              {PLANO_ESCOLA.consultoria}{" "}
              <Link to={PLANO_ESCOLA.consultoriaHref} className="font-semibold text-primary hover:underline">
                Falar sobre consultoria
              </Link>
            </p>
          </div>

          <Button
            className="mt-6 w-full"
            disabled={criando !== null}
            onClick={() => assinar("escola", { professores, alunos })}
          >
            {criando === "escola" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Gerando a cobrança...
              </>
            ) : (
              <>
                Gerar cobrança de {formatarPreco(previas.escola?.precoFinalCentavos ?? total)}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Quer ajustar os assentos?{" "}
            <Link to="/planos#escola" className="font-semibold text-primary hover:underline">
              Voltar ao simulador
            </Link>
          </p>
        </div>
      </>
    )
  }

  /* ---------------- Escolher um plano ---------------- */
  const escolhido = params.get("plano")

  return (
    <>
      <PageHeader
        title="Assinar"
        subtitle="Contrate direto por aqui, com Pix. O acesso é liberado assim que o pagamento é confirmado."
      />

      {avisoIndisponivel}
      {campoCupom(AUTOATENDIMENTO.map((p) => ({ plan: p.id })))}

      <div className="grid gap-5 lg:grid-cols-2">
        {AUTOATENDIMENTO.map((plano) => (
          <div
            key={plano.id}
            className={`flex flex-col rounded-3xl border bg-card p-7 shadow-sm ${
              escolhido === plano.id ? "border-primary ring-2 ring-primary/20" : ""
            }`}
          >
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              {plano.publico}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold">{plano.nome}</h3>
            <p className="mt-3 flex items-baseline gap-1.5">
              {preco(plano.id, plano.precoCentavos)}
              <span className="text-sm text-muted-foreground">
                {plano.periodo === "ano" ? "/ano" : "/mês"}
              </span>
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{plano.resumo}</p>
            {plano.nota && <p className="mt-2 text-xs text-muted-foreground">{plano.nota}</p>}
            <div className="flex-1" />
            <Button
              className="mt-5 w-full"
              disabled={criando !== null}
              onClick={() => assinar(plano.id)}
            >
              {criando === plano.id ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Abrindo o pagamento...
                </>
              ) : (
                <>
                  Assinar com Pix
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border bg-muted/40 p-5 text-sm">
        <School className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
        <p className="text-muted-foreground">
          <strong className="text-foreground">É uma escola?</strong> O valor depende de quantos
          professores e alunos vão usar. Faça a simulação na{" "}
          <Link to="/planos#escola" className="font-semibold text-primary hover:underline">
            página de planos
          </Link>{" "}
          e gere a cobrança por lá — a liberação da gestão de turmas acontece depois que nossa equipe
          valida a instituição.
        </p>
      </div>

      {params.get("erro") && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {NOMES_PLANO[params.get("erro") ?? ""] ?? "O pagamento"} não pôde ser iniciado. Tente
            novamente.
          </p>
          <button
            type="button"
            className="ml-auto shrink-0 font-semibold underline"
            onClick={() => setParams({}, { replace: true })}
          >
            fechar
          </button>
        </div>
      )}
    </>
  )
}
