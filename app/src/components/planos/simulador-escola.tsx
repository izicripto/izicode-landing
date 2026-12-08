import { useState, type ReactNode } from "react"
import { PLANO_ESCOLA, calcularEscola, formatarPreco } from "@/lib/planos"

export interface SimulacaoEscola {
  professores: number
  alunos: number
  /** Mensalidade em centavos, calculada por calcularEscola de lib/planos. */
  total: number
}

/**
 * Simulador de mensalidade do Pacote Escola.
 *
 * Usado em /planos e em /escolas. A conta vem de calcularEscola, a mesma
 * que a tela de assinatura usa — e o servidor recalcula antes de cobrar.
 * Os botões mudam de uma página para a outra, por isso entram por
 * `children`, que recebe os assentos escolhidos.
 */
export function SimuladorEscola({ children }: { children: (s: SimulacaoEscola) => ReactNode }) {
  const [professores, setProfessores] = useState(5)
  const [alunos, setAlunos] = useState(120)
  const total = calcularEscola(professores, alunos)
  // Preço por aluno é o número que a direção da escola usa para decidir:
  // ele revela que a conta melhora conforme a escola cresce.
  const porAluno = alunos > 0 ? Math.round(total / alunos) : 0

  return (
    <div className="rounded-3xl border bg-card p-7 shadow-sm">
      <h3 className="font-display text-xl font-bold">Simule a mensalidade da sua escola</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        A base já inclui {PLANO_ESCOLA.professoresInclusos} professores e{" "}
        {PLANO_ESCOLA.alunosInclusos} alunos. Acima disso, você paga só pelos assentos a mais.
      </p>

      <div className="mt-6 space-y-6">
        <label className="block">
          <div className="mb-2 flex items-center justify-between text-sm font-semibold">
            <span>Professores</span>
            <span className="tabular-nums text-primary">{professores}</span>
          </div>
          <input
            type="range"
            min={1}
            max={40}
            value={professores}
            onChange={(e) => setProfessores(Number(e.target.value))}
            className="w-full accent-[var(--primary)]"
          />
        </label>

        <label className="block">
          <div className="mb-2 flex items-center justify-between text-sm font-semibold">
            <span>Alunos</span>
            <span className="tabular-nums text-primary">{alunos}</span>
          </div>
          <input
            type="range"
            min={10}
            max={800}
            step={10}
            value={alunos}
            onChange={(e) => setAlunos(Number(e.target.value))}
            className="w-full accent-[var(--primary)]"
          />
        </label>
      </div>

      <div className="mt-6 rounded-2xl bg-muted/60 p-5">
        <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
          Mensalidade estimada
        </p>
        <p className="font-display text-3xl font-extrabold tabular-nums">
          {formatarPreco(total)}
          <span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          dá <strong className="tabular-nums text-foreground">{formatarPreco(porAluno)}</strong> por
          aluno por mês
        </p>
        <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
          Base {formatarPreco(PLANO_ESCOLA.baseCentavos)} · professor extra{" "}
          {formatarPreco(PLANO_ESCOLA.professorExtraCentavos)} · aluno extra{" "}
          {formatarPreco(PLANO_ESCOLA.alunoExtraCentavos)}
        </p>
      </div>

      {children({ professores, alunos, total })}
    </div>
  )
}
