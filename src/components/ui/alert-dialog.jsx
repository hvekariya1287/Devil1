export const AlertDialog = ({ children }) => <div>{children}</div>
export const AlertDialogTrigger = ({ children }) => <div>{children}</div>
export const AlertDialogContent = ({ children }) => <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">{children}</div>
export const AlertDialogHeader = ({ children }) => <div>{children}</div>
export const AlertDialogTitle = ({ children }) => <h2 className="text-xl font-bold">{children}</h2>
export const AlertDialogDescription = ({ children }) => <p className="text-gray-400">{children}</p>
export const AlertDialogFooter = ({ children }) => <div className="flex justify-end gap-2 mt-4">{children}</div>
export const AlertDialogAction = ({ children, onClick, className }) => <button onClick={onClick} className={className}>{children}</button>
export const AlertDialogCancel = ({ children, className }) => <button className={className}>{children}</button>