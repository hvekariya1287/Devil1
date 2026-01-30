import { cn } from "@/lib/utils"
export const ScrollArea = ({ children, className }) => (
  <div className={cn("overflow-y-auto custom-scrollbar", className)}>
    {children}
  </div>
)
