import * as React from "react"

import { cn } from "@/lib/utils"
import { FieldContext } from "@/components/ui/field-context"

/*
  Campo de formulário: rótulo + controle + ajuda + erro, já associados.

    <Field label="Nome da turma" help="Como aparece para os alunos." error={erro}>
      <Input value={nome} onChange={...} />
    </Field>

  O Input/Textarea/Select que estiver dentro recebe sozinho o id do
  rótulo, o aria-describedby (ajuda e erro) e o aria-invalid.
  O erro substitui a ajuda no visual, mas é anunciado por leitores de
  tela assim que aparece.
*/
function Field({
  label,
  help,
  error,
  required = false,
  id: idProp,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode
  help?: React.ReactNode
  error?: React.ReactNode
  required?: boolean
  children: React.ReactNode
}) {
  const autoId = React.useId()
  const id = idProp ?? autoId
  const helpId = `${id}-ajuda`
  const errorId = `${id}-erro`
  const invalid = Boolean(error)

  const describedBy = invalid ? errorId : help ? helpId : undefined

  const value = React.useMemo(
    () => ({ id, describedBy, invalid, required }),
    [id, describedBy, invalid, required]
  )

  return (
    <FieldContext.Provider value={value}>
      <div
        data-slot="field"
        data-invalid={invalid || undefined}
        className={cn("flex flex-col gap-1.5", className)}
        {...props}
      >
        <label
          htmlFor={id}
          data-slot="field-label"
          className="text-sm font-semibold text-foreground"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          )}
        </label>
        {children}
        {help && !invalid && (
          <p id={helpId} data-slot="field-help" className="text-sm text-muted-foreground">
            {help}
          </p>
        )}
        <p
          id={errorId}
          data-slot="field-error"
          aria-live="polite"
          className={cn("text-sm font-medium text-destructive", !invalid && "hidden")}
        >
          {error}
        </p>
      </div>
    </FieldContext.Provider>
  )
}

export { Field }
