import * as React from "react"

/*
  O que o Field entrega ao controle que está dentro dele: o id que o
  rótulo aponta, os ids de ajuda e erro (para aria-describedby) e se o
  campo está inválido ou é obrigatório.
*/
export type FieldContextValue = {
  id: string
  describedBy?: string
  invalid: boolean
  required: boolean
}

export const FieldContext = React.createContext<FieldContextValue | null>(null)

type ControlProps = {
  id?: string
  required?: boolean
  "aria-describedby"?: string
  "aria-invalid"?: React.AriaAttributes["aria-invalid"]
}

/*
  Usado por Input, Textarea e Select. Dentro de um Field, completa as
  props de acessibilidade; fora dele, devolve as props como vieram.
  O que a página passar explicitamente sempre vence.
*/
export function useFieldControlProps<P extends ControlProps>(props: P): P {
  const field = React.useContext(FieldContext)
  if (!field) return props

  const describedBy =
    [props["aria-describedby"], field.describedBy].filter(Boolean).join(" ") ||
    undefined

  return {
    ...props,
    id: props.id ?? field.id,
    required: props.required ?? (field.required || undefined),
    "aria-describedby": describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
  }
}

/*
  Estilo comum a Input, Textarea e Select: fundo branco, borda com
  contraste de controle (≥ 3:1), foco pelo contorno primário.
*/
export const controlClass =
  "w-full min-w-0 rounded-md border border-input bg-card px-3 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive md:text-sm"
