import { cn } from "@/lib/utils"

export const Card = ({ className, ...props }) => <div className={cn("rounded-xl border border-[#1f1f2e] bg-[#13131a]", className)} {...props} />
export const CardHeader = ({ className, ...props }) => <div className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
export const CardTitle = ({ className, ...props }) => <h3 className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
export const CardDescription = ({ className, ...props }) => <p className={cn("text-sm text-gray-400", className)} {...props} />
export const CardContent = ({ className, ...props }) => <div className={cn("p-6 pt-0", className)} {...props} />