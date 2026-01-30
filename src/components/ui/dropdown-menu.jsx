import * as React from "react"
import { cn } from "@/lib/utils"

export const DropdownMenu = ({ children }) => {
  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef(null)

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {React.Children.map(children, (child) => {
        if (child.type === DropdownMenuTrigger) {
          return React.cloneElement(child, { onClick: () => setOpen(!open) })
        }
        if (child.type === DropdownMenuContent) {
          return open ? child : null
        }
        return child
      })}
    </div>
  )
}

export const DropdownMenuTrigger = ({ children, onClick, asChild }) => {
  return <div onClick={onClick} className="cursor-pointer">{children}</div>
}

export const DropdownMenuContent = ({ children, className }) => {
  return (
    <div className={cn(
      "absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-md border border-[#1f1f2e] bg-[#13131a] p-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none",
      className
    )}>
      {children}
    </div>
  )
}

export const DropdownMenuItem = ({ children, onClick, className }) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center rounded-sm px-2 py-1.5 text-sm text-white hover:bg-[#1f1f2e] transition-colors",
        className
      )}
    >
      {children}
    </button>
  )
}