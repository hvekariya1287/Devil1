export const Dialog = ({ children, open }) => open ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">{children}</div> : null
export const DialogContent = ({ children, className }) => <div className={`bg-[#13131a] p-6 rounded-lg ${className}`}>{children}</div>
export const DialogHeader = ({ children }) => <div>{children}</div>
export const DialogTitle = ({ children }) => <h2 className="text-xl font-bold">{children}</h2>
export const DialogFooter = ({ children, className }) => <div className={className}>{children}</div>