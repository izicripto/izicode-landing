import * as React from "react"

import { cn } from "@/lib/utils"
import { controlClass, useFieldControlProps } from "@/components/ui/field-context"

function Textarea({ className, rows = 4, ...props }: React.ComponentProps<"textarea">) {
  const controlProps = useFieldControlProps(props)
  return (
    <textarea
      rows={rows}
      data-slot="textarea"
      className={cn(controlClass, "min-h-20 py-2 leading-relaxed", className)}
      {...controlProps}
    />
  )
}

export { Textarea }
