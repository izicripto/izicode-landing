import * as React from "react"
import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { controlClass, useFieldControlProps } from "@/components/ui/field-context"

/*
  Select nativo estilizado. Nativo de propósito: no celular abre o
  seletor do sistema e a acessibilidade vem pronta. `className` vai para
  o <select>; `wrapperClassName` controla a largura do conjunto.

    <Select value={ano} onChange={...}>
      <option value="6">6º ano</option>
    </Select>
*/
function Select({
  className,
  wrapperClassName,
  children,
  ...props
}: React.ComponentProps<"select"> & { wrapperClassName?: string }) {
  const controlProps = useFieldControlProps(props)
  return (
    <div data-slot="select-wrapper" className={cn("relative w-full", wrapperClassName)}>
      <select
        data-slot="select"
        className={cn(controlClass, "h-10 appearance-none pr-9", className)}
        {...controlProps}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { Select }
