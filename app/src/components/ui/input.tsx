import * as React from "react"

import { cn } from "@/lib/utils"
import { controlClass, useFieldControlProps } from "@/components/ui/field-context"

function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  const controlProps = useFieldControlProps(props)
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        controlClass,
        "h-10 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-foreground",
        className
      )}
      {...controlProps}
    />
  )
}

export { Input }
