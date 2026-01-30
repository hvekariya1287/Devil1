import * as React from "react"
import { cn } from "@/lib/utils"

export const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    className={cn("flex min-h-[80px] w-full rounded-md border border-[#1f1f2e] bg-[#13131a] px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#5b2cff]", className)}
    ref={ref}
    {...props}
  />
))